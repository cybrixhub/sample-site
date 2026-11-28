"use client";

import { useEffect, useRef } from "react";
import { unitPrice, unitStatus, type Tower, type UnitType } from "@/lib/towers";
import { fmtAed } from "@/lib/units";

const VIDEO: Record<string, string> = { A: "/media/tour-hall.mp4", B: "/media/tour-villa.mp4", C: "/media/tour-hall.mp4", D: "/media/tour-villa.mp4" };

/** Simple video tour in a dialog: plays on open; Esc, the backdrop or the button closes it. */
export default function TourModal({ tower, floor, type, onClose }: { tower: Tower; floor: number; type: UnitType; onClose: () => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const status = unitStatus(tower, floor, type.code);
  const unit = `${floor}${type.code}`;

  useEffect(() => {
    closeBtn.current?.focus();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); document.documentElement.style.overflow = prev; };
  }, [onClose]);

  const book = () => {
    onClose();
    window.dispatchEvent(new CustomEvent("aurelian:book", { detail: tower.listing }));
    requestAnimationFrame(() => document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" }));
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={`Video tour of apartment ${unit}`} className="fixed inset-0 z-[80] grid place-items-center bg-black/80 p-3 md:p-8" onClick={onClose}>
      <div className="swap w-full max-w-5xl overflow-hidden rounded-[1.25rem] bg-ink text-paper" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 p-4 md:p-5">
          <div>
            <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold-soft">{tower.name} · {tower.community}</p>
            <p className="display mt-1 text-2xl md:text-3xl">Apartment {unit} · {type.name}</p>
          </div>
          <button ref={closeBtn} type="button" onClick={onClose} className="btn btn-light !min-h-10 shrink-0" aria-label="Close video tour">Close ✕</button>
        </div>
        <video src={VIDEO[type.code]} autoPlay muted loop playsInline controls className="aspect-video w-full bg-black object-cover" />
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:p-5">
          <p className="text-sm text-paper/75">
            {type.sqft.toLocaleString("en-US")} sq ft · {type.view} view · {status === "available" ? fmtAed(unitPrice(tower, floor, type)) : status === "reserved" ? "Reserved" : "Sold"}
            <span className="block text-[0.7rem] text-paper/45">Sample video tour (Pexels) — each listing would use its own footage.</span>
          </p>
          <button type="button" onClick={book} disabled={status === "sold"} className="btn border-white bg-white text-ink hover:!border-gold-soft hover:!bg-gold-soft disabled:!opacity-40">{status === "sold" ? "Sold" : "Book a viewing"}</button>
        </div>
      </div>
    </div>
  );
}
