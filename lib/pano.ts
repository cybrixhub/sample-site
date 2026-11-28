import * as THREE from "three";
import { SCENE_BY_ID, type TourLink, type TourScene } from "./tour";

/**
 * Minimal, dependency-free 360° panorama engine on three.js.
 * - render on demand (idle = zero GPU work), paused when off-screen / tab hidden
 * - low-res placeholder first, 4096px texture swapped in when ready
 * - small LRU texture cache; everything disposed in destroy()
 */

const TWO_PI = Math.PI * 2;
const FOV_MIN = 35;
const FOV_MAX = 95;
const dirFromUV = (u: number, v: number, out = new THREE.Vector3()) => {
  const lon = u * TWO_PI;
  const lat = Math.PI / 2 - v * Math.PI;
  return out.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
};

export interface PanoCallbacks {
  onFirstFrame(): void;
  onSceneShown(scene: TourScene): void;
  onLoading(loading: boolean): void;
  onHeading(lonRad: number): void;
  onInteract(): void;
}

export class PanoEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(72, 1, 0.1, 1100);
  private mat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  private geo: THREE.SphereGeometry;
  private cache = new Map<string, THREE.Texture>(); // key: file or file-lo
  private lon = 0;
  private lat = 0;
  private vLon = 0;
  private vLat = 0;
  private fov = 44;
  private fovTarget = 44;
  private raf = 0;
  private last = 0;
  private visible = true;
  private firstFrame = false;
  private dragging = false;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private autoRotate = false;
  private zoomWheel = false;
  get tourMode() {
    return this.zoomWheel;
  }
  private transition: { t: number; from: number; swap?: () => void; swapped: boolean } | null = null;
  private current: TourScene | null = null;
  private loadToken = 0;
  private hotspots: { el: HTMLElement; dir: THREE.Vector3 }[] = [];
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private loader = new THREE.TextureLoader();
  private reduced: boolean;
  private disposed = false;
  private maxAniso: number;

  constructor(
    private host: HTMLElement,
    private hotspotLayer: HTMLElement,
    private cb: PanoCallbacks,
  ) {
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
    this.maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const cv = this.renderer.domElement;
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:default";
    cv.setAttribute("aria-hidden", "true");
    host.appendChild(cv);

    // Sphere whose vertices follow the same (u,v)→direction convention as hotspots.
    this.geo = new THREE.SphereGeometry(500, 64, 40);
    const pos = this.geo.attributes.position as THREE.BufferAttribute;
    const uv = this.geo.attributes.uv as THREE.BufferAttribute;
    const d = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      dirFromUV(uv.getX(i), 1 - uv.getY(i), d).multiplyScalar(500);
      pos.setXYZ(i, d.x, d.y, d.z);
    }
    pos.needsUpdate = true;
    this.scene.add(new THREE.Mesh(this.geo, this.mat));

    cv.addEventListener("pointerdown", this.onDown);
    cv.addEventListener("pointermove", this.onMove);
    cv.addEventListener("pointerup", this.onUp);
    cv.addEventListener("pointercancel", this.onUp);
    cv.addEventListener("wheel", this.onWheel, { passive: false });
    document.addEventListener("visibilitychange", this.onVis);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.request();
    });
    this.io.observe(host);
    this.ro = new ResizeObserver(this.resize);
    this.ro.observe(host);
    this.resize();
  }

  /* ---------- public API ---------- */
  /** intro = ambient slow drift, page scroll still works; tour = full control. */
  /** slow cinematic pan used by the guided tour */
  setDrift(on: boolean) {
    this.autoRotate = on && !this.reduced;
    this.request();
  }
  setMode(tour: boolean) {
    const cv = this.renderer.domElement;
    this.zoomWheel = tour;
    cv.style.touchAction = tour ? "none" : "pan-y";
    cv.style.cursor = tour ? "grab" : "default";
    this.autoRotate = !tour && !this.reduced;
    this.fovTarget = tour ? 75 : 44;
    if (this.reduced) this.fov = this.fovTarget;
    this.request();
  }
  zoom(delta: number) {
    this.fovTarget = Math.min(FOV_MAX, Math.max(FOV_MIN, this.fovTarget + delta));
    this.request();
  }
  look(dLon: number, dLat: number) {
    this.vLon += dLon;
    this.vLat += dLat;
    this.request();
  }
  setHotspots(layer: { el: HTMLElement; link: TourLink }[]) {
    this.hotspots = layer.map(({ el, link }) => ({ el, dir: dirFromUV(link.u, link.v) }));
    this.request();
  }
  clearHotspots() {
    this.hotspots = [];
  }

  /** Show a scene. First call is instant; subsequent calls use a short "walk-in" transition. */
  show(scene: TourScene, opts: { animate?: boolean; lookAt?: { u: number; v: number } } = {}) {
    const token = ++this.loadToken;
    const apply = () => {
      if (this.disposed || token !== this.loadToken) return;
      const lo = this.cache.get(scene.file + "-lo");
      const hi = this.cache.get(scene.file);
      this.setTexture(hi ?? lo ?? null);
      const target = opts.lookAt ?? { u: scene.u, v: scene.v };
      this.lon = target.u * TWO_PI;
      this.lat = Math.PI / 2 - target.v * Math.PI;
      this.vLon = this.vLat = 0;
      this.current = scene;
      this.cb.onSceneShown(scene);
      this.request();
    };
    const begin = async () => {
      this.cb.onLoading(!this.cache.has(scene.file) && !this.cache.has(scene.file + "-lo"));
      // placeholder first (tiny), then the full panorama
      const lo = await this.load(scene.file + "-lo");
      if (token !== this.loadToken || this.disposed) return;
      const animate = opts.animate && this.current && !this.reduced;
      if (animate) {
        this.transition = { t: 0, from: this.fov, swap: apply, swapped: false };
      } else apply();
      this.cb.onLoading(!lo);
      this.request();
      const hi = await this.load(scene.file);
      if (token !== this.loadToken || this.disposed || !hi) return;
      if (!this.transition) this.setTexture(hi);
      else {
        const prev = this.transition.swap;
        this.transition.swap = () => {
          prev?.();
          this.setTexture(hi);
        };
      }
      this.cb.onLoading(false);
      this.request();
      this.trim(scene);
    };
    void begin();
  }

  /** Warm the cache for rooms the user is likely to visit next. */
  preload(ids: string[]) {
    for (const id of ids) {
      const s = SCENE_BY_ID.get(id);
      if (s && !this.cache.has(s.file)) void this.load(s.file);
    }
  }

  getHeading() {
    return this.lon;
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
    document.removeEventListener("visibilitychange", this.onVis);
    const cv = this.renderer.domElement;
    cv.removeEventListener("pointerdown", this.onDown);
    cv.removeEventListener("pointermove", this.onMove);
    cv.removeEventListener("pointerup", this.onUp);
    cv.removeEventListener("pointercancel", this.onUp);
    cv.removeEventListener("wheel", this.onWheel);
    this.cache.forEach((t) => t.dispose());
    this.cache.clear();
    this.geo.dispose();
    this.mat.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    cv.remove();
  }

  /* ---------- internals ---------- */
  private load(name: string): Promise<THREE.Texture | null> {
    const hit = this.cache.get(name);
    if (hit) return Promise.resolve(hit);
    return new Promise((resolve) => {
      this.loader.load(
        `/tour/${name}.jpg`,
        (t) => {
          if (this.disposed) return t.dispose();
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = this.maxAniso;
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          this.cache.set(name, t);
          resolve(t);
        },
        undefined,
        () => resolve(null),
      );
    });
  }

  private setTexture(t: THREE.Texture | null) {
    this.mat.map = t;
    this.mat.color.set(t ? 0xffffff : 0x000000);
    this.mat.needsUpdate = true;
    this.request();
  }

  /** keep current + its linked neighbours; free the rest (4096² ≈ 32 MB of VRAM each). */
  private trim(scene: TourScene) {
    const keep = new Set<string>([scene.file, ...scene.links.map((l) => SCENE_BY_ID.get(l.to)?.file ?? "")]);
    for (const [k, t] of this.cache) {
      const base = k.replace(/-lo$/, "");
      if (!keep.has(base) && t !== this.mat.map) {
        t.dispose();
        this.cache.delete(k);
      }
    }
  }

  private resize = () => {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.request();
  };

  private onVis = () => {
    if (!document.hidden) this.request();
  };

  private onDown = (e: PointerEvent) => {
    this.renderer.domElement.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.dragging = true;
    this.autoRotate = false;
    this.cb.onInteract();
    this.vLon = this.vLat = 0;
    if (this.pointers.size === 2) this.pinch = this.pinchDist();
    this.renderer.domElement.style.cursor = "grabbing";
  };
  private onMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (this.pointers.size === 2) {
      const d = this.pinchDist();
      this.fovTarget = this.fov = Math.min(FOV_MAX, Math.max(FOV_MIN, this.fov * (this.pinch / (d || 1))));
      this.pinch = d;
    } else {
      const k = (this.fov * Math.PI) / 180 / (this.host.clientHeight || 1);
      this.lon -= dx * k;
      this.lat += dy * k;
      this.vLon = -dx * k;
      this.vLat = dy * k;
    }
    this.request();
  };
  private onUp = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 0) {
      this.dragging = false;
      this.renderer.domElement.style.cursor = this.zoomWheel ? "grab" : "default";
    }
    this.request();
  };
  private onWheel = (e: WheelEvent) => {
    if (!this.zoomWheel) return; // let the page scroll when the tour isn't active
    e.preventDefault();
    this.fovTarget = Math.min(FOV_MAX, Math.max(FOV_MIN, this.fovTarget + e.deltaY * 0.04));
    this.request();
  };
  private pinchDist() {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private request = () => {
    if (!this.raf && this.visible && !document.hidden && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  };

  private frame = (now: number) => {
    this.raf = 0;
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 1 / 60;
    this.last = now;
    let busy = false;

    if (this.autoRotate) {
      this.lon += dt * (this.zoomWheel ? 0.07 : 0.035);
      busy = true;
    }
    if (!this.dragging && (Math.abs(this.vLon) > 1e-5 || Math.abs(this.vLat) > 1e-5)) {
      this.lon += this.vLon;
      this.lat += this.vLat;
      const f = Math.pow(0.001, dt); // inertia decay
      this.vLon *= f;
      this.vLat *= f;
      busy = true;
    }
    this.lat = Math.max(-1.4, Math.min(1.4, this.lat));

    if (Math.abs(this.fov - this.fovTarget) > 0.05) {
      this.fov += (this.fovTarget - this.fov) * (1 - Math.exp(-dt * 10));
      busy = true;
    }

    // walk-in transition: push forward (fov narrows), swap, then settle back
    let fade = 1;
    const tr = this.transition;
    if (tr) {
      tr.t += dt;
      busy = true;
      const D = 0.28;
      if (!tr.swapped && tr.t < D) {
        const k = tr.t / D;
        fade = 1 - k * k;
        this.camera.fov = this.fov * (1 - 0.28 * k);
      } else {
        if (!tr.swapped) {
          tr.swapped = true;
          tr.swap?.();
        }
        const k = Math.min(1, (tr.t - D) / 0.45);
        fade = k;
        this.camera.fov = this.fov * (1.16 - 0.16 * (1 - Math.pow(1 - k, 3)));
        if (k >= 1) this.transition = null;
      }
      this.renderer.domElement.style.opacity = String(Math.max(0, Math.min(1, fade)));
    } else {
      this.camera.fov = this.fov;
      this.renderer.domElement.style.opacity = "1";
    }

    this.camera.updateProjectionMatrix();
    this.camera.lookAt(
      Math.cos(this.lat) * Math.cos(this.lon),
      Math.sin(this.lat),
      Math.cos(this.lat) * Math.sin(this.lon),
    );
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
    this.updateHotspots();
    this.cb.onHeading(this.lon);

    if (!this.firstFrame && this.mat.map) {
      this.firstFrame = true;
      this.cb.onFirstFrame();
    }
    if (busy && this.visible && !document.hidden) this.raf = requestAnimationFrame(this.frame);
    else this.last = 0;
  };

  private tmp = new THREE.Vector3();
  private updateHotspots() {
    if (!this.hotspots.length) return;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    for (const hs of this.hotspots) {
      this.tmp.copy(hs.dir).multiplyScalar(400).project(this.camera);
      const inFront = this.tmp.z < 1;
      const x = (this.tmp.x * 0.5 + 0.5) * w;
      const y = (-this.tmp.y * 0.5 + 0.5) * h;
      const on = inFront && x > -40 && x < w + 40 && y > -40 && y < h + 40;
      hs.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      hs.el.style.visibility = on ? "visible" : "hidden";
    }
  }
}
