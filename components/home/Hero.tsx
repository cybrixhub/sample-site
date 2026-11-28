"use client";

import { useState } from "react";
import { COMMUNITIES, TYPES } from "@/lib/listings";

export const SEARCH_EVENT = "aurelian:search";
export interface SearchDetail { type: string; area: string; price: string }

/**
 * A normal, full-height hero: a short looping aerial clip of Downtown Dubai (muted, 1.3 MB, played by
 * the GPU's video decoder) behind a headline and a quick property search. No scroll hijacking —
 * the page scrolls natively, so it stays smooth on any machine.
 */
export default function Hero() {
  const [type, setType] = useState<string>("All");
  const [area, setArea] = useState(COMMUNITIES[0]);
  const [price, setPrice] = useState("any");

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent<SearchDetail>(SEARCH_EVENT, { detail: { type, area, price } }));
    document.getElementById("listings")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="top" aria-label="Aurelian — Dubai properties" className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-night text-white">
      <video
        className="absolute inset-0 -z-10 h-full w-full object-cover"
        src="/media/hero-burj.mp4"
        poster="/photos/burj-vista-1.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(10,10,12,0.85)_0%,rgba(10,10,12,0.35)_45%,rgba(10,10,12,0.35)_100%)]" />

      <div className="mx-auto w-full max-w-[1400px] px-5 pb-10 pt-32 md:px-10 md:pb-16">
        <p className="rise text-[0.72rem] uppercase tracking-[0.32em] text-white/75">Aurelian · Dubai real estate</p>
        <h1 className="display rise mt-5 max-w-4xl text-[clamp(2.8rem,7.5vw,6.8rem)] leading-[0.95]" style={{ ["--d" as string]: "0.1s" }}>
          Find your home <em className="font-light italic text-[#f1dcb4]">in Dubai.</em>
        </h1>
        <p className="rise mt-5 max-w-xl text-base leading-relaxed text-white/85 md:text-lg" style={{ ["--d" as string]: "0.2s" }}>
          Apartments, penthouses and villas in Downtown, the Marina, the Palm and Creek Harbour — with video tours of every home.
        </p>

        <form onSubmit={search} className="rise mt-9 grid gap-2 rounded-[1.25rem] bg-white p-2 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]" style={{ ["--d" as string]: "0.3s" }} aria-label="Search properties">
          <label className="rounded-xl px-4 py-2.5 hover:bg-sand/60">
            <span className="block text-[0.62rem] uppercase tracking-[0.18em] text-muted">Property type</span>
            <select value={type} onChange={(e) => setType(e.target.value)} className="mt-0.5 w-full bg-transparent text-[0.95rem] outline-none">
              {TYPES.map((t) => <option key={t} value={t}>{t === "All" ? "Any type" : t}</option>)}
            </select>
          </label>
          <label className="rounded-xl px-4 py-2.5 hover:bg-sand/60">
            <span className="block text-[0.62rem] uppercase tracking-[0.18em] text-muted">Area</span>
            <select value={area} onChange={(e) => setArea(e.target.value)} className="mt-0.5 w-full bg-transparent text-[0.95rem] outline-none">
              {COMMUNITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="rounded-xl px-4 py-2.5 hover:bg-sand/60">
            <span className="block text-[0.62rem] uppercase tracking-[0.18em] text-muted">Budget</span>
            <select value={price} onChange={(e) => setPrice(e.target.value)} className="mt-0.5 w-full bg-transparent text-[0.95rem] outline-none">
              <option value="any">Any budget</option>
              <option value="2">Up to AED 2M</option>
              <option value="5">Up to AED 5M</option>
              <option value="25">Up to AED 25M</option>
            </select>
          </label>
          <button type="submit" className="btn btn-solid !min-h-14 !rounded-xl sm:col-span-2 lg:col-span-1">Search</button>
        </form>

        <dl className="rise mt-8 flex flex-wrap gap-x-10 gap-y-3 text-sm text-white/80" style={{ ["--d" as string]: "0.4s" }}>
          {[["8", "Homes listed"], ["4", "Towers"], ["From AED 1.15M", "Prices"]].map(([n, l]) => (
            <div key={l} className="flex items-baseline gap-2"><dd className="display text-2xl text-white">{n}</dd><dt>{l}</dt></div>
          ))}
        </dl>
      </div>
    </section>
  );
}
