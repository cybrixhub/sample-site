"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DollhouseEngine } from "@/lib/dollhouse";
import type { PanoEngine } from "@/lib/pano";
import { roomArea, type Listing, type Room } from "@/lib/listings";
import { SCENE_BY_ID } from "@/lib/tour";

type Tab = "model" | "360";

export default function PropertyExperience({ listing }: { listing: Listing }) {
  const [tab, setTab] = useState<Tab>("model");
  const [levelIdx, setLevelIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const panoRooms = useMemo(
    () => listing.levels.flatMap((lv) => lv.rooms.filter((r) => r.pano).map((r) => ({ ...r, level: lv.name }))),
    [listing],
  );
  const [panoRoom, setPanoRoom] = useState(panoRooms[0]?.id ?? "");
  const [panoOpened, setPanoOpened] = useState(false);

  const level = listing.levels[levelIdx];
  const roomById = useMemo(() => new Map(listing.levels.flatMap((lv) => lv.rooms.map((r) => [r.id, r] as const))), [listing]);
  const sel = selected ? roomById.get(selected) : undefined;

  const enter = (r: Room) => {
    if (!r.pano) return;
    setPanoRoom(r.id);
    setPanoOpened(true);
    setTab("360");
  };

  return (
    <div className="overflow-hidden rounded-[1.5rem] border hairline bg-card">
      {/* toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline px-4 py-3 md:px-5">
        <div className="flex gap-1 rounded-full bg-sand p-1" role="tablist" aria-label="View">
          {([["model", "3D model"], ["360", "360° walkthrough"]] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k}
              onClick={() => { setTab(k); if (k === "360") setPanoOpened(true); }}
              className={`min-h-10 rounded-full px-4 text-[0.72rem] uppercase tracking-[0.16em] transition-colors md:px-5 ${tab === k ? "bg-ink text-paper" : "text-ink/70 hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        {tab === "model" && listing.levels.length > 1 && (
          <div className="flex gap-2" role="group" aria-label="Level">
            {listing.levels.map((lv, i) => (
              <button key={lv.name} type="button" aria-pressed={i === levelIdx} onClick={() => { setLevelIdx(i); setSelected(null); }} className="chip">{lv.name}</button>
            ))}
          </div>
        )}
        {tab === "360" && <p className="text-xs text-muted">Drag to look around · use + / − to zoom</p>}
      </div>

      <div className="grid lg:grid-cols-[1fr_20rem]">
        <div className="relative h-[62svh] min-h-[420px] bg-[radial-gradient(120%_100%_at_50%_30%,#fbf8f2_0%,#ebe3d5_100%)] md:h-[70svh]">
          <div className={tab === "model" ? "absolute inset-0" : "hidden"}>
            <Model level={level} levelKey={`${listing.id}-${levelIdx}`} selected={selected} onSelect={setSelected} />
          </div>
          {panoOpened && (
            <div className={tab === "360" ? "absolute inset-0" : "hidden"}>
              <Pano sceneId={roomById.get(panoRoom)?.pano ?? "lounge"} title={roomById.get(panoRoom)?.name ?? ""} />
            </div>
          )}
        </div>

        {/* side panel */}
        <aside className="border-t hairline p-4 md:p-5 lg:max-h-[70svh] lg:overflow-y-auto lg:border-l lg:border-t-0">
          {tab === "model" ? (
            <>
              {sel ? (
                <div key={sel.id} className="swap rounded-2xl bg-sand/70 p-4">
                  <p className="text-[0.66rem] uppercase tracking-[0.2em] text-gold">Selected room</p>
                  <p className="display mt-1 text-3xl text-ink">{sel.name}</p>
                  <p className="mt-1 text-sm text-muted">{roomArea(sel)} m² · {sel.w.toFixed(1)} × {sel.d.toFixed(1)} m</p>
                  {sel.pano ? (
                    <button type="button" className="btn btn-solid mt-4 w-full" onClick={() => enter(sel)}>Step inside · 360°</button>
                  ) : (
                    <p className="mt-3 text-xs text-muted">Shown in the 3D model only.</p>
                  )}
                </div>
              ) : (
                <p className="rounded-2xl bg-sand/70 p-4 text-sm text-muted">Drag to rotate, scroll or pinch to zoom. Tap any room to select it, then step inside.</p>
              )}
              <p className="mt-5 text-[0.66rem] uppercase tracking-[0.2em] text-muted">{level.name} · {level.rooms.length} rooms</p>
              <ul className="mt-2 divide-y divide-ink/10">
                {level.rooms.map((r) => (
                  <li key={r.id}>
                    <button type="button" aria-pressed={r.id === selected} onClick={() => setSelected(r.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left text-sm transition-colors ${r.id === selected ? "bg-ink text-paper" : "text-ink hover:bg-sand"}`}>
                      <span>{r.name}</span>
                      <span className={`tabular-nums text-xs ${r.id === selected ? "text-paper/70" : "text-muted"}`}>{roomArea(r)} m²{r.pano ? " · 360°" : ""}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="text-[0.66rem] uppercase tracking-[0.2em] text-muted">Rooms in 360° · {panoRooms.length}</p>
              <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
                {panoRooms.map((r) => (
                  <li key={r.id}>
                    <button type="button" aria-pressed={r.id === panoRoom} onClick={() => setPanoRoom(r.id)}
                      className={`flex w-full items-center gap-3 overflow-hidden rounded-xl border p-1.5 text-left transition-colors ${r.id === panoRoom ? "border-ink bg-ink text-paper" : "hairline hover:border-ink/40"}`}>
                      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg">
                        <Image src={`/tour/${r.pano}-th.jpg`} alt="" fill unoptimized sizes="64px" className="object-cover" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{r.name}</span>
                        <span className={`block text-[0.65rem] ${r.id === panoRoom ? "text-paper/70" : "text-muted"}`}>{r.level} · {roomArea(r)} m²</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn mt-5 w-full" onClick={() => setTab("model")}>Back to 3D model</button>
              <p className="mt-4 text-[0.7rem] leading-relaxed text-muted">360° views use sample photography (CC0) to demonstrate the experience; each listing would use its own captures.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ---------------- 3D model ---------------- */
function Model({ level, levelKey, selected, onSelect }: { level: Listing["levels"][number]; levelKey: string; selected: string | null; onSelect: (id: string | null) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const engine = useRef<DollhouseEngine | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const levelRef = useRef(level);
  const selectRef = useRef(onSelect);
  useEffect(() => { levelRef.current = level; selectRef.current = onSelect; });

  useEffect(() => {
    const el = host.current, lay = labels.current;
    if (!el || !lay) return;
    let dead = false;
    (async () => {
      try {
        const { DollhouseEngine } = await import("@/lib/dollhouse");
        if (dead) return;
        const low = matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;
        const eng = new DollhouseEngine(el, lay, { onSelect: (id) => selectRef.current(id), onReady: () => {} }, low);
        engine.current = eng;
        eng.setLevel(levelRef.current);
        setState("ready");
      } catch {
        setState("failed");
      }
    })();
    return () => { dead = true; engine.current?.destroy(); engine.current = null; };
  }, []);

  useEffect(() => { engine.current?.setLevel(level); }, [levelKey, level]);
  useEffect(() => { engine.current?.select(selected); }, [selected, levelKey]);

  return (
    <div className="absolute inset-0">
      <div ref={host} className="absolute inset-0" role="application" aria-label="3D model of the property. Drag to rotate, scroll to zoom, select a room." />
      <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" />
      {state === "loading" && <p role="status" className="absolute inset-0 grid place-items-center text-xs uppercase tracking-[0.24em] text-muted">Building 3D model…</p>}
      {state === "failed" && <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted">3D isn&apos;t supported on this device. The room schedule below lists every space.</p>}
      {state === "ready" && (
        <div className="absolute bottom-3 right-3 flex gap-2">
          <button type="button" aria-label="Zoom in" className="grid h-10 w-10 place-items-center rounded-full border hairline bg-card/90 text-lg text-ink backdrop-blur hover:bg-ink hover:text-paper" onClick={() => engine.current?.zoom(0.82)}>+</button>
          <button type="button" aria-label="Zoom out" className="grid h-10 w-10 place-items-center rounded-full border hairline bg-card/90 text-lg text-ink backdrop-blur hover:bg-ink hover:text-paper" onClick={() => engine.current?.zoom(1.2)}>−</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 360° ---------------- */
function Pano({ sceneId, title }: { sceneId: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const engine = useRef<PanoEngine | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const first = useRef(sceneId);

  useEffect(() => {
    const el = host.current, lay = layer.current;
    if (!el || !lay) return;
    let dead = false;
    (async () => {
      const { PanoEngine } = await import("@/lib/pano");
      if (dead) return;
      const eng = new PanoEngine(el, lay, { onFirstFrame: () => setLive(true), onSceneShown: () => {}, onLoading: setLoading, onHeading: () => {}, onInteract: () => {} });
      engine.current = eng;
      eng.setMode(false);
      eng.zoom(30);
      const s = SCENE_BY_ID.get(first.current);
      if (s) eng.show(s);
    })();
    return () => { dead = true; engine.current?.destroy(); engine.current = null; };
  }, []);

  useEffect(() => {
    const s = SCENE_BY_ID.get(sceneId);
    if (s && engine.current) engine.current.show(s, { animate: true });
  }, [sceneId]);

  return (
    <div className="absolute inset-0 bg-ink">
      <Image src={`/tour/${sceneId}-st.jpg`} alt="" fill unoptimized sizes="70vw" className="object-cover" />
      <div ref={host} className="absolute inset-0 transition-opacity duration-700" style={{ opacity: live ? 1 : 0 }} role="application" aria-label={`360° view of ${title}. Drag to look around.`} />
      <div ref={layer} className="hidden" />
      <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-card/90 px-4 py-2 text-sm text-ink backdrop-blur">{title}</div>
      {(!live || loading) && <p role="status" className="absolute bottom-4 left-4 rounded-full bg-card/90 px-4 py-2 text-[0.65rem] uppercase tracking-[0.2em] text-muted">Loading 360°…</p>}
      <div className="absolute bottom-3 right-3 flex gap-2">
        <button type="button" aria-label="Zoom in" className="grid h-10 w-10 place-items-center rounded-full bg-card/90 text-lg text-ink backdrop-blur" onClick={() => engine.current?.zoom(-10)}>+</button>
        <button type="button" aria-label="Zoom out" className="grid h-10 w-10 place-items-center rounded-full bg-card/90 text-lg text-ink backdrop-blur" onClick={() => engine.current?.zoom(10)}>−</button>
      </div>
    </div>
  );
}
