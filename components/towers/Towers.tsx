"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import TourModal from "./TourModal";
import { TOWERS, floorAvailability, typesOnFloor, unitPrice, unitStatus, type Tower, type UnitType } from "@/lib/towers";
import { fmtAedShort } from "@/lib/units";

const STATUS_STYLE = {
  available: "bg-emerald-600/10 text-emerald-800 border-emerald-700/20",
  reserved: "bg-amber-500/10 text-amber-800 border-amber-600/25",
  sold: "bg-ink/5 text-muted border-ink/10",
} as const;

const defaultFloor = (t: Tower) => {
  for (let f = Math.round(t.floors * 0.6); f > t.firstResidential; f--) if (floorAvailability(t, f) >= 2) return f;
  return t.firstResidential;
};

/** Choose a tower → floor → apartment, then watch its video tour. Plain HTML/CSS, no 3D: fast everywhere. */
export default function Towers() {
  const [towerId, setTowerId] = useState(TOWERS[0].id);
  const tower = TOWERS.find((t) => t.id === towerId)!;
  const [floor, setFloor] = useState(() => defaultFloor(TOWERS[0]));
  const [unitCode, setUnitCode] = useState<string | null>(null);
  const [tour, setTour] = useState<UnitType | null>(null);

  const units = useMemo(() => typesOnFloor(tower, floor).map((t) => ({ t, status: unitStatus(tower, floor, t.code), price: unitPrice(tower, floor, t) })), [tower, floor]);
  const picked = units.find((u) => u.t.code === unitCode) ?? units.find((u) => u.status === "available") ?? units[0];
  const floors = useMemo(() => Array.from({ length: tower.floors - tower.firstResidential + 1 }, (_, i) => tower.floors - i), [tower]);

  const chooseTower = (t: Tower) => { setTowerId(t.id); setFloor(defaultFloor(t)); setUnitCode(null); };
  const chooseFloor = (f: number) => { setFloor(Math.min(tower.floors, Math.max(tower.firstResidential, f))); setUnitCode(null); };
  const close = useCallback(() => setTour(null), []);

  return (
    <section id="towers" aria-labelledby="towers-title" className="bg-paper py-20 md:py-28">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Choose your apartment</p>
            <h2 id="towers-title" className="display mt-3 text-[clamp(2.4rem,5.5vw,4.6rem)] text-ink">Pick a tower, a floor, <em className="italic text-gold">a home.</em></h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">Three simple steps. Every apartment has a video tour and live availability.</p>
        </div>

        {/* step 1: tower */}
        <p className="mt-10 text-[0.68rem] uppercase tracking-[0.2em] text-muted">1 · Tower</p>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4" role="radiogroup" aria-label="Tower">
          {TOWERS.map((t) => {
            const on = t.id === tower.id;
            return (
              <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => chooseTower(t)}
                className={`group overflow-hidden rounded-2xl border bg-card text-left transition-shadow ${on ? "border-ink shadow-[0_18px_40px_-24px_rgba(0,0,0,0.5)]" : "hairline hover:border-ink/40"}`}>
                <span className="relative block aspect-[16/10] overflow-hidden">
                  <Image src={`/photos/${t.photo}.jpg`} alt="" fill sizes="(min-width:1024px) 22vw, 45vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  {on && <span className="absolute right-2 top-2 rounded-full bg-ink px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-paper">Selected</span>}
                </span>
                <span className="block p-3 md:p-4">
                  <span className="display block text-xl text-ink md:text-2xl">{t.name}</span>
                  <span className="block text-xs text-muted">{t.community} · {t.floors} floors · {t.handover}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          {/* step 2: floor */}
          <div className="rounded-[1.25rem] border hairline bg-card p-5">
            <p className="text-[0.68rem] uppercase tracking-[0.2em] text-muted">2 · Floor</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button type="button" aria-label="Floor down" onClick={() => chooseFloor(floor - 1)} className="grid h-11 w-11 place-items-center rounded-full border hairline text-lg hover:bg-ink hover:text-paper">−</button>
              <p className="display text-5xl tabular-nums text-ink" aria-live="polite">{floor}</p>
              <button type="button" aria-label="Floor up" onClick={() => chooseFloor(floor + 1)} className="grid h-11 w-11 place-items-center rounded-full border hairline text-lg hover:bg-ink hover:text-paper">+</button>
            </div>
            <p className="mt-1 text-center text-xs text-muted">{floorAvailability(tower, floor)} of {units.length} available</p>
            {/* building elevation: one bar per floor, coloured by availability */}
            <div className="no-scrollbar mx-auto mt-4 flex max-h-[22rem] w-40 flex-col gap-[2px] overflow-y-auto rounded-t-[2rem] border-x border-t hairline bg-sand/40 px-3 pb-2 pt-6" role="listbox" aria-label="Floors">
              {floors.map((f) => {
                const a = floorAvailability(tower, f);
                const on = f === floor;
                return (
                  <button key={f} type="button" role="option" aria-selected={on} aria-label={`Floor ${f}, ${a} available`} onClick={() => chooseFloor(f)}
                    className={`h-[7px] shrink-0 rounded-[2px] transition-colors ${on ? "bg-gold" : a === 0 ? "bg-ink/20 hover:bg-ink/40" : "bg-[#9fbccb] hover:bg-[#6f9ab0]"}`} />
                );
              })}
            </div>
            <div className="mt-3 flex justify-center gap-4 text-[0.66rem] text-muted">
              <span className="flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm bg-[#9fbccb]" />Available</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm bg-ink/20" />Sold out</span>
            </div>
          </div>

          {/* step 3: apartment */}
          <div className="min-w-0 rounded-[1.25rem] border hairline bg-card p-5 md:p-6">
            <p className="text-[0.68rem] uppercase tracking-[0.2em] text-muted">3 · Apartment on floor {floor}</p>
            <ul className="mt-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
              {units.map(({ t, status, price }) => {
                const on = picked?.t.code === t.code;
                return (
                  <li key={t.code} className="min-w-0">
                    <button type="button" aria-pressed={on} onClick={() => setUnitCode(t.code)}
                      className={`flex h-full w-full flex-col gap-2 rounded-2xl border p-4 text-left transition-colors ${on ? "border-ink bg-sand/60" : "hairline hover:border-ink/40"}`}>
                      <span className="flex items-center justify-between gap-3">
                        <span className="display text-2xl text-ink">{floor}{t.code}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] ${STATUS_STYLE[status]}`}>{status}</span>
                      </span>
                      <span className="text-sm text-ink">{t.name}</span>
                      <span className="text-xs text-muted">{t.sqft.toLocaleString("en-US")} sq ft · {t.view} view</span>
                      <span className="mt-auto pt-2 text-lg tabular-nums text-ink">{status === "sold" ? "Sold" : fmtAedShort(price)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {picked && (
              <div className="mt-5 flex flex-col gap-3 border-t hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted">Selected: <span className="text-ink">{tower.name} · Apartment {floor}{picked.t.code} · {picked.t.name}</span></p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={() => setTour(picked.t)} className="btn btn-solid">▶ Watch video tour</button>
                  <a href="#booking" onClick={() => window.dispatchEvent(new CustomEvent("aurelian:book", { detail: tower.listing }))} className="btn">Book a viewing</a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {tour && <TourModal tower={tower} floor={floor} type={tour} onClose={close} />}
    </section>
  );
}
