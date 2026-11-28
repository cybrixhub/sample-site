import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { isIndoor, type Level, type Room, type RoomKind } from "./listings";

/**
 * Architectural "dollhouse" model generated from a floor plan: floors, walls with door
 * openings, glazing to balconies, window bands on the facade and furnished rooms.
 * Orbit from any angle; click a room to select it. Renders only while something moves.
 */

export interface DollhouseCallbacks {
  onSelect(roomId: string | null): void;
  onReady(): void;
}

const WALL_H = 2.5;
const T = 0.08; // half of a party wall
const EPS = 0.02;

type Edge = { a: number; b: number; fixed: number; axis: "x" | "z"; side: -1 | 1 };

const C = {
  wall: 0xf3efe8, oak: 0xc29a6b, oakDark: 0x8f6a45, marble: 0xece8e1, tile: 0xdcd8d0, deck: 0xa8825c, grass: 0x8fa36c,
  fabric: 0xe7e1d6, fabricDark: 0x5b5650, dark: 0x34302b, brass: 0xb8955a, plant: 0x5f7d4e, water: 0x7cc0d3, glass: 0xcfe3ea, stone: 0xdcd5c8,
};

export class DollhouseEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
  private controls: OrbitControls;
  private group = new THREE.Group();
  private mats = new Map<string, THREE.Material>();
  private box = new THREE.BoxGeometry(1, 1, 1);
  private cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  private sph = new THREE.SphereGeometry(0.5, 16, 12);
  private floors: THREE.Mesh[] = [];
  private labels: { el: HTMLElement; pos: THREE.Vector3 }[] = [];
  private dir: THREE.DirectionalLight;
  private ro: ResizeObserver;
  private raf = 0;
  private intro = 0;
  private fitDist = 10;
  private ready = false;
  private autoUntil = 0;
  private selected: string | null = null;
  private hl: THREE.MeshStandardMaterial;
  private down = { x: 0, y: 0 };
  private ray = new THREE.Raycaster();
  private disposed = false;

  constructor(private host: HTMLElement, private labelLayer: HTMLElement, private cb: DollhouseCallbacks, low: boolean) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const cv = this.renderer.domElement;
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab";
    host.appendChild(cv);

    this.scene.add(new THREE.HemisphereLight(0xfffaf2, 0xcfc4b2, 1.6));
    this.dir = new THREE.DirectionalLight(0xfff1dd, 2.2);
    this.dir.castShadow = true;
    this.dir.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
    this.dir.shadow.bias = -0.0004;
    this.dir.shadow.normalBias = 0.02;
    this.dir.shadow.radius = 4;
    this.scene.add(this.dir, this.dir.target);
    this.scene.add(this.group);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: 0.12 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.31;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.hl = new THREE.MeshStandardMaterial({ color: 0xd9b46c, roughness: 0.5, emissive: 0x6b4a12, emissiveIntensity: 0.25 });

    this.controls = new OrbitControls(this.camera, cv);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.maxPolarAngle = 1.32;
    this.controls.minPolarAngle = 0.15;
    this.controls.autoRotateSpeed = 0.6;
    this.controls.addEventListener("start", () => { this.autoUntil = 0; this.controls.autoRotate = false; cv.style.cursor = "grabbing"; });
    this.controls.addEventListener("end", () => (cv.style.cursor = "grab"));
    this.controls.addEventListener("change", this.request);

    cv.addEventListener("pointerdown", this.onDown);
    cv.addEventListener("pointerup", this.onUp);
    this.ro = new ResizeObserver(this.resize);
    this.ro.observe(host);
  }

  /* ---------------- public ---------------- */
  setLevel(level: Level, opts: { animate?: boolean } = {}) {
    this.clear();
    const rooms = level.rooms;
    const minX = Math.min(...rooms.map((r) => r.x)), maxX = Math.max(...rooms.map((r) => r.x + r.w));
    const minZ = Math.min(...rooms.map((r) => r.z)), maxZ = Math.max(...rooms.map((r) => r.z + r.d));
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    this.group.position.set(-cx, 0, -cz);
    const W = maxX - minX, D = maxZ - minZ, size = Math.max(W, D);

    // plinth
    this.add("stone", W + 0.8, 0.3, D + 0.8, cx, -0.15, cz, false);
    for (const room of rooms) this.buildRoom(room, rooms);

    // light + camera fit
    const s = size * 0.75;
    this.dir.position.set(size * 0.6, size * 1.2, size * 0.45);
    Object.assign(this.dir.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: size * 4 });
    this.dir.shadow.camera.updateProjectionMatrix();
    this.controls.minDistance = size * 0.55;
    this.controls.maxDistance = size * 3.4;
    this.controls.target.set(0, 0.6, 0);
    const portrait = this.host.clientWidth < this.host.clientHeight;
    this.fitDist = size * (portrait ? 1.95 : 1.75);
    this.camera.position.set(0.5, 0.62, 0.6).normalize().multiplyScalar(this.fitDist);
    if (opts.animate !== false) {
      this.intro = 1;
      this.camera.position.multiplyScalar(1.6);
    }
    this.controls.autoRotate = true;
    this.autoUntil = performance.now() + 9000;
    this.selected = null;
    this.makeLabels(rooms);
    this.resize();
    this.request();
  }

  select(id: string | null) {
    this.selected = id;
    for (const f of this.floors) {
      const on = f.userData.roomId === id;
      f.material = on ? this.hl : (f.userData.base as THREE.Material);
    }
    for (const l of this.labels) l.el.dataset.on = String(l.el.dataset.room === id);
    this.request();
  }

  zoom(f: number) {
    const off = this.camera.position.clone().sub(this.controls.target).multiplyScalar(f);
    const len = THREE.MathUtils.clamp(off.length(), this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.copy(this.controls.target).add(off.setLength(len));
    this.request();
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.controls.dispose();
    const cv = this.renderer.domElement;
    cv.removeEventListener("pointerdown", this.onDown);
    cv.removeEventListener("pointerup", this.onUp);
    this.clear();
    this.mats.forEach((m) => m.dispose());
    this.hl.dispose();
    [this.box, this.cyl, this.sph].forEach((g) => g.dispose());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry !== this.box && m.geometry !== this.cyl && m.geometry !== this.sph) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    cv.remove();
  }

  /* ---------------- building ---------------- */
  private mat(key: keyof typeof C, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    const k = key + JSON.stringify(opts);
    let m = this.mats.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: C[key], roughness: 0.82, ...opts });
      this.mats.set(k, m);
    }
    return m;
  }

  private add(mk: keyof typeof C | THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, shadow = true, geo: THREE.BufferGeometry = this.box) {
    const m = new THREE.Mesh(geo, typeof mk === "string" ? this.mat(mk) : mk);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  private floorMat(k: RoomKind) {
    if (k === "bath") return this.mat("marble", { roughness: 0.35 });
    if (k === "kitchen" || k === "entry" || k === "stair" || k === "maid") return this.mat("tile", { roughness: 0.5 });
    if (k === "balcony" || k === "terrace" || k === "pool") return this.mat("deck");
    if (k === "garden") return this.mat("grass", { roughness: 1 });
    return this.mat("oak", { roughness: 0.6 });
  }

  private buildRoom(r: Room, all: Room[]) {
    const indoor = isIndoor(r.kind);
    const floor = this.add(this.floorMat(r.kind), r.w - 0.02, 0.1, r.d - 0.02, r.x + r.w / 2, 0.05, r.z + r.d / 2, false);
    floor.userData = { roomId: r.id, base: floor.material };
    this.floors.push(floor);

    const edges: Edge[] = [
      { a: r.x, b: r.x + r.w, fixed: r.z, axis: "x", side: -1 },
      { a: r.x, b: r.x + r.w, fixed: r.z + r.d, axis: "x", side: 1 },
      { a: r.z, b: r.z + r.d, fixed: r.x, axis: "z", side: -1 },
      { a: r.z, b: r.z + r.d, fixed: r.x + r.w, axis: "z", side: 1 },
    ];
    for (const e of edges) {
      // neighbours whose opposite edge coincides with this edge
      const ns = all.filter((o) => o !== r).map((o) => {
        const of = e.axis === "x" ? (e.side < 0 ? o.z + o.d : o.z) : (e.side < 0 ? o.x + o.w : o.x);
        if (Math.abs(of - e.fixed) > EPS) return null;
        const oa = e.axis === "x" ? o.x : o.z, ob = e.axis === "x" ? o.x + o.w : o.z + o.d;
        const a = Math.max(e.a, oa), b = Math.min(e.b, ob);
        return b - a > EPS ? { o, a, b } : null;
      }).filter((n): n is { o: Room; a: number; b: number } => !!n).sort((p, q) => p.a - q.a);

      // walk the edge: neighbour spans + uncovered (exterior) spans
      let cur = e.a;
      const spans: { a: number; b: number; o?: Room }[] = [];
      for (const n of ns) {
        if (n.a > cur + EPS) spans.push({ a: cur, b: n.a });
        spans.push({ a: n.a, b: n.b, o: n.o });
        cur = Math.max(cur, n.b);
      }
      if (e.b > cur + EPS) spans.push({ a: cur, b: e.b });

      for (const s of spans) {
        const otherIndoor = s.o ? isIndoor(s.o.kind) : false;
        if (indoor && s.o && otherIndoor) this.partition(e, s.a, s.b, r, s.o);
        else if (indoor && s.o && !otherIndoor) this.glazing(e, s.a, s.b, true);
        else if (indoor && !s.o) {
          if (r.kind === "bath" || r.kind === "stair" || r.kind === "maid") this.wall(e, s.a, s.b, 0, WALL_H);
          else this.windowWall(e, s.a, s.b);
        } else if (!indoor && !s.o && r.kind !== "garden") this.railing(e, s.a, s.b);
      }
    }
    this.furnish(r);
  }

  /** wall segment along an edge between a..b, from y0 to y1, inset into this room */
  private wall(e: Edge, a: number, b: number, y0: number, y1: number, mk: keyof typeof C | THREE.Material = "wall", thick = T, shadow = true) {
    const len = b - a;
    if (len < 0.05) return;
    const off = e.fixed - e.side * thick / 2;
    const mid = (a + b) / 2;
    if (e.axis === "x") this.add(mk, len, y1 - y0, thick, mid, (y0 + y1) / 2, off, shadow);
    else this.add(mk, thick, y1 - y0, len, off, (y0 + y1) / 2, mid, shadow);
  }

  private partition(e: Edge, a: number, b: number, r: Room, o: Room) {
    const len = b - a;
    const noDoor = (r.kind === "bath" && o.kind === "bath") || len < 1.3;
    if (noDoor) return this.wall(e, a, b, 0, WALL_H);
    const door = Math.min(1.0, len * 0.4), c = (a + b) / 2;
    this.wall(e, a, c - door / 2, 0, WALL_H);
    this.wall(e, c + door / 2, b, 0, WALL_H);
    this.wall(e, c - door / 2, c + door / 2, 2.1, WALL_H);
  }

  private glass() {
    let m = this.mats.get("glass");
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false });
      this.mats.set("glass", m);
    }
    return m;
  }

  private glazing(e: Edge, a: number, b: number, full: boolean) {
    this.wall(e, a, b, full ? 0.1 : 0.9, 2.3, this.glass(), 0.03, false);
    this.wall(e, a, b, 2.3, WALL_H);
    const n = Math.max(1, Math.round((b - a) / 1.6));
    for (let i = 0; i <= n; i++) {
      const p = a + ((b - a) * i) / n;
      this.wall(e, p - 0.03, p + 0.03, 0.1, 2.3, "dark", 0.06, false);
    }
  }

  private windowWall(e: Edge, a: number, b: number) {
    this.wall(e, a, b, 0, 0.6);
    this.glazing(e, a, b, false);
  }

  private railing(e: Edge, a: number, b: number) {
    this.wall(e, a, b, 0.1, 1.05, this.glass(), 0.03, false);
    this.wall(e, a, b, 1.02, 1.08, "dark", 0.05, false);
  }

  /* ---------------- furniture ---------------- */
  private furnish(r: Room) {
    const cx = r.x + r.w / 2, cz = r.z + r.d / 2;
    const long = r.w >= r.d; // orient along the longer side
    const L = long ? r.w : r.d, S = long ? r.d : r.w;
    // place in room-local coords (u along long side, v across), convert to world
    const P = (u: number, v: number) => (long ? [cx + u, cz + v] : [cx + v, cz + u]) as [number, number];
    const B = (mk: keyof typeof C, lu: number, h: number, lv: number, u: number, y: number, v: number, geo?: THREE.BufferGeometry) => {
      const [x, z] = P(u, v);
      return this.add(mk, long ? lu : lv, h, long ? lv : lu, x, y, z, true, geo);
    };
    const plant = (u: number, v: number) => {
      B("dark", 0.38, 0.4, 0.38, u, 0.3, v, this.cyl);
      B("plant", 0.7, 0.9, 0.7, u, 0.95, v, this.sph);
    };

    switch (r.kind) {
      case "living": case "family": {
        const sofa = Math.min(3, L * 0.5);
        B("oakDark", Math.min(L * 0.6, 3.4), 0.01, Math.min(S * 0.55, 2.6), 0, 0.105, 0); // rug
        B("fabric", sofa, 0.42, 0.95, 0, 0.31, S / 2 - 0.75);
        B("fabric", sofa, 0.5, 0.22, 0, 0.6, S / 2 - 0.32);
        B("oak", 1.2, 0.36, 0.65, 0, 0.28, S / 2 - 1.9);
        B("fabric", 0.85, 0.42, 0.85, -sofa / 2 - 0.4, 0.31, S / 2 - 2.0);
        B("dark", Math.min(2.2, L * 0.4), 0.5, 0.42, 0, 0.35, -S / 2 + 0.3);
        if (S > 4) B("fabricDark", 2.2, 0.75, 1.0, -L / 2 + 1.6, 0.48, -S / 2 + 1.4);
        plant(L / 2 - 0.45, S / 2 - 0.45);
        break;
      }
      case "majlis": {
        B("oakDark", L * 0.7, 0.01, S * 0.6, 0, 0.105, 0);
        B("fabric", L * 0.7, 0.38, 0.8, 0, 0.29, S / 2 - 0.6);
        B("fabric", 0.8, 0.38, S * 0.6, -L * 0.35 + 0.4, 0.29, 0);
        B("fabric", 0.8, 0.38, S * 0.6, L * 0.35 - 0.4, 0.29, 0);
        B("brass", 0.9, 0.3, 0.9, 0, 0.25, 0, this.cyl);
        break;
      }
      case "kitchen": {
        B("marble", L - 0.3, 0.9, 0.62, 0, 0.55, -S / 2 + 0.38);
        B("dark", L - 0.3, 0.04, 0.64, 0, 1.02, -S / 2 + 0.38);
        B("wall", L - 0.3, 0.7, 0.36, 0, 1.95, -S / 2 + 0.24);
        if (S > 2.6) {
          B("marble", Math.min(2.2, L * 0.55), 0.9, 0.95, 0, 0.55, 0.5);
          B("dark", Math.min(2.2, L * 0.55) + 0.05, 0.04, 1.0, 0, 1.02, 0.5);
          for (const k of [-0.6, 0, 0.6]) B("oakDark", 0.38, 0.7, 0.38, k, 0.45, 1.25, this.cyl);
        }
        break;
      }
      case "dining": {
        const tl = Math.min(2.4, L - 1.4);
        B("oak", tl, 0.06, 1.0, 0, 0.78, 0);
        B("dark", tl * 0.8, 0.7, 0.12, 0, 0.42, 0);
        const n = Math.max(2, Math.floor(tl / 0.7));
        for (let i = 0; i < n; i++) {
          const u = -tl / 2 + 0.35 + (i * (tl - 0.7)) / Math.max(1, n - 1);
          B("fabric", 0.45, 0.5, 0.45, u, 0.35, -0.8);
          B("fabric", 0.45, 0.5, 0.45, u, 0.35, 0.8);
        }
        B("brass", 0.5, 0.06, 0.5, 0, 2.2, 0, this.cyl);
        break;
      }
      case "bedroom": case "master": {
        const bw = r.kind === "master" ? 1.9 : 1.5;
        // bed against the long wall at -v
        B("oakDark", bw + 0.2, 0.9, 0.12, 0, 0.55, -S / 2 + 0.12);
        B("fabric", bw, 0.5, 2.05, 0, 0.35, -S / 2 + 1.2);
        B("fabricDark", bw, 0.06, 0.8, 0, 0.62, -S / 2 + 1.75);
        B("wall", bw * 0.4, 0.14, 0.4, -bw / 4, 0.67, -S / 2 + 0.45);
        B("wall", bw * 0.4, 0.14, 0.4, bw / 4, 0.67, -S / 2 + 0.45);
        B("oak", 0.5, 0.5, 0.42, -bw / 2 - 0.45, 0.35, -S / 2 + 0.35);
        B("oak", 0.5, 0.5, 0.42, bw / 2 + 0.45, 0.35, -S / 2 + 0.35);
        if (L > 3.6) B("oak", 0.62, 2.2, Math.min(2.4, S - 1), L / 2 - 0.42, 1.2, 0.2);
        if (S > 3.5) B("oakDark", bw + 1, 0.01, 1.4, 0, 0.105, -S / 2 + 2.6);
        plant(-L / 2 + 0.45, S / 2 - 0.45);
        break;
      }
      case "bath": {
        if (L > 2.2) {
          B("marble", 1.7, 0.55, 0.78, -L / 2 + 0.95, 0.38, -S / 2 + 0.47, this.box);
          B("water", 1.5, 0.02, 0.6, -L / 2 + 0.95, 0.66, -S / 2 + 0.47);
        }
        B("oak", Math.min(1.4, L * 0.45), 0.8, 0.5, L / 2 - Math.min(1.4, L * 0.45) / 2 - 0.15, 0.5, S / 2 - 0.35);
        B("marble", Math.min(1.4, L * 0.45), 0.05, 0.52, L / 2 - Math.min(1.4, L * 0.45) / 2 - 0.15, 0.92, S / 2 - 0.35);
        break;
      }
      case "study": {
        B("oak", Math.min(1.6, L * 0.5), 0.05, 0.7, 0, 0.75, -S / 2 + 0.5);
        B("dark", 0.5, 0.8, 0.5, 0, 0.5, -S / 2 + 1.2);
        if (L > 2.5) B("oak", 0.4, 2, Math.min(2, S - 0.6), L / 2 - 0.3, 1.1, 0);
        break;
      }
      case "balcony": case "terrace": {
        for (const k of [-1, 1]) B("fabric", 0.7, 0.35, 1.7, k * 0.6 - L / 4, 0.28, 0);
        B("oak", 0.6, 0.45, 0.6, -L / 4 + 1.5, 0.33, 0, this.cyl);
        plant(L / 2 - 0.6, 0);
        if (L > 6) { B("oak", 1.6, 0.06, 0.9, L / 4, 0.75, 0); for (const k of [-0.55, 0.55]) { B("fabric", 0.45, 0.45, 0.45, L / 4 + k, 0.33, -0.7); B("fabric", 0.45, 0.45, 0.45, L / 4 + k, 0.33, 0.7); } }
        break;
      }
      case "pool": {
        const pl = L * 0.6, ps = S * 0.5;
        B("water", pl, 0.04, ps, -L * 0.1, 0.11, 0);
        for (let i = 0; i < 3; i++) B("fabric", 0.7, 0.3, 1.8, L * 0.25 + i * 0.95, 0.26, 0);
        plant(L / 2 - 0.5, -S / 2 + 0.5);
        break;
      }
      case "garden": {
        for (const k of [-0.3, 0.25]) {
          B("oakDark", 0.18, 1.6, 0.18, L * k, 0.9, 0, this.cyl);
          B("plant", 1.6, 1.5, 1.6, L * k, 2.1, 0, this.sph);
        }
        break;
      }
      case "entry": {
        B("oak", Math.min(1.4, L * 0.6), 0.85, 0.36, 0, 0.53, -S / 2 + 0.25);
        plant(L / 2 - 0.35, S / 2 - 0.35);
        break;
      }
      case "maid": {
        B("fabric", 1.0, 0.45, 2.0, -L / 2 + 0.7, 0.32, 0);
        break;
      }
      case "stair": {
        const n = 9;
        for (let i = 0; i < n; i++) B("oak", L * 0.8 / n, 0.18 * (i + 1), S * 0.45, -L * 0.4 + (i + 0.5) * (L * 0.8 / n), 0.09 * (i + 1) + 0.1, -S * 0.2);
        break;
      }
    }
  }

  /* ---------------- labels / picking ---------------- */
  private makeLabels(rooms: Room[]) {
    this.labelLayer.innerHTML = "";
    this.labels = rooms.map((r) => {
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.room = r.id;
      el.className = "dh-label";
      el.textContent = r.name;
      el.addEventListener("click", () => this.cb.onSelect(r.id));
      this.labelLayer.appendChild(el);
      return { el, pos: new THREE.Vector3(r.x + r.w / 2, 1.4, r.z + r.d / 2) };
    });
  }

  private placeLabels() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const v = new THREE.Vector3();
    for (const l of this.labels) {
      v.copy(l.pos).add(this.group.position).project(this.camera);
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      l.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      l.el.style.visibility = v.z < 1 ? "visible" : "hidden";
    }
  }

  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY };
  };
  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(p, this.camera);
    const hit = this.ray.intersectObjects(this.floors, false)[0];
    this.cb.onSelect(hit ? (hit.object.userData.roomId as string) : null);
  };

  private clear() {
    this.group.clear();
    this.floors = [];
    this.labelLayer.innerHTML = "";
    this.labels = [];
  }

  private resize = () => {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 52 : 38;
    this.camera.updateProjectionMatrix();
    this.request();
  };

  private request = () => {
    if (!this.raf && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  };

  private frame = () => {
    this.raf = 0;
    let busy = false;
    if (this.intro > 0) {
      // ease the camera in from further out
      const t = this.controls.target;
      const off = this.camera.position.clone().sub(t);
      off.multiplyScalar(1 - 0.06 * this.intro);
      this.camera.position.copy(t).add(off);
      if (off.length() <= this.fitDist) { off.setLength(this.fitDist); this.camera.position.copy(t).add(off); this.intro = 0; }
      busy = true;
    }
    if (this.controls.autoRotate && performance.now() > this.autoUntil) this.controls.autoRotate = false;
    if (this.controls.update()) busy = true;
    if (this.controls.autoRotate) busy = true;
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
    if (!this.ready) { this.ready = true; this.cb.onReady(); }
    if (busy) this.request();
  };
}
