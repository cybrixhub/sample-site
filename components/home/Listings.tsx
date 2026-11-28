"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { SEARCH_EVENT, type SearchDetail } from "./Hero";
import { COMMUNITIES, LISTINGS, TYPES, type Listing } from "@/lib/listings";
import { fmtAedShort } from "@/lib/units";

const PRICES = [
  { id: "any", label: "Any price", max: Infinity },
  { id: "2", label: "Up to AED 2M", max: 2_000_000 },
  { id: "5", label: "Up to AED 5M", max: 5_000_000 },
  { id: "25", label: "Up to AED 25M", max: 25_000_000 },
] as const;
const SORTS = { featured: "Featured", low: "Price: low to high", high: "Price: high to low", size: "Largest first" } as const;
const RANK = ["sky-penthouse", "palm-villa", "burj-vista-2b", "marina-edge-1b", "creek-3b", "jbr-2b", "hills-townhouse", "bay-studio"];
const img = (p: string) => `/photos/${p}.jpg`;

export default function Listings() {
  const [type, setType] = useState<(typeof TYPES)[number]>("All");
  const [area, setArea] = useState(COMMUNITIES[0]);
  const [beds, setBeds] = useState("any");
  const [price, setPrice] = useState<(typeof PRICES)[number]["id"]>("any");
  const [sort, setSort] = useState<keyof typeof SORTS>("featured");
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);

  // the hero search form fills these filters
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<SearchDetail>).detail;
      setType(d.type as (typeof TYPES)[number]);
      setArea(d.area);
      setPrice(d.price as (typeof PRICES)[number]["id"]);
      setBeds("any");
      setQ("");
    };
    window.addEventListener(SEARCH_EVENT, on);
    return () => window.removeEventListener(SEARCH_EVENT, on);
  }, []);

  const results = useMemo(() => {
    const max = PRICES.find((p) => p.id === price)?.max ?? Infinity;
    const s = query.trim().toLowerCase();
    const list = LISTINGS.filter((l) =>
      (type === "All" || l.type === type) &&
      (area === COMMUNITIES[0] || l.community === area) &&
      (beds === "any" || (beds === "4" ? l.beds >= 4 : l.beds === Number(beds))) &&
      l.priceAed <= max &&
      (!s || `${l.name} ${l.community} ${l.building} ${l.type} ${l.developer} ${l.tags.join(" ")}`.toLowerCase().includes(s)),
    );
    if (sort === "featured") list.sort((a, b) => RANK.indexOf(a.id) - RANK.indexOf(b.id));
    if (sort === "low") list.sort((a, b) => a.priceAed - b.priceAed);
    if (sort === "high") list.sort((a, b) => b.priceAed - a.priceAed);
    if (sort === "size") list.sort((a, b) => b.sqft - a.sqft);
    return list;
  }, [type, area, beds, price, sort, query]);

  const reset = () => { setType("All"); setArea(COMMUNITIES[0]); setBeds("any"); setPrice("any"); setQ(""); setSort("featured"); };
  const featured = sort === "featured" && results.length > 2 ? results[0] : null;
  const rest = featured ? results.slice(1) : results;

  return (
    <section id="listings" aria-labelledby="listings-title" className="bg-sand/60 py-24 md:py-32">
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">The collection · {LISTINGS.length} homes</p>
            <h2 id="listings-title" className="display mt-4 text-[clamp(2.6rem,6.5vw,5.4rem)] text-ink">Choose a home. <em className="italic text-gold">Walk through it.</em></h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">From a canal-side studio to a beachfront villa on the Palm. Every listing opens as a full 3D model you can turn to any angle, with 360° views of its rooms.</p>
        </div>

        {/* filters */}
        <div className="mt-10 rounded-[1.25rem] border hairline bg-card p-4 md:p-5" role="search" aria-label="Filter properties">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Property type">
            {TYPES.map((t) => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className="chip shrink-0">{t === "All" ? "All types" : t}</button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-[0.68rem] uppercase tracking-[0.18em] text-muted">Search
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, area, view…" className="field normal-case tracking-normal" />
            </label>
            <label className="text-[0.68rem] uppercase tracking-[0.18em] text-muted">Area
              <select value={area} onChange={(e) => setArea(e.target.value)} className="field normal-case tracking-normal">
                {COMMUNITIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-[0.68rem] uppercase tracking-[0.18em] text-muted">Bedrooms
              <select value={beds} onChange={(e) => setBeds(e.target.value)} className="field normal-case tracking-normal">
                <option value="any">Any</option><option value="0">Studio</option><option value="1">1 bed</option><option value="2">2 beds</option><option value="3">3 beds</option><option value="4">4+ beds</option>
              </select>
            </label>
            <label className="text-[0.68rem] uppercase tracking-[0.18em] text-muted">Budget
              <select value={price} onChange={(e) => setPrice(e.target.value as typeof price)} className="field normal-case tracking-normal">
                {PRICES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label className="text-[0.68rem] uppercase tracking-[0.18em] text-muted">Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="field normal-case tracking-normal">
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
        </div>

        <p className="mt-6 text-sm text-muted" role="status" aria-live="polite">
          {results.length} {results.length === 1 ? "property" : "properties"}
        </p>

        {results.length === 0 ? (
          <div className="mt-6 rounded-[1.25rem] border hairline bg-card px-6 py-20 text-center">
            <p className="display text-3xl text-ink">No properties match those filters.</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted">Try a wider budget or another area — or ask us about off-market homes.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" className="btn" onClick={reset}>Clear filters</button>
              <a href="#booking" className="btn btn-solid">Talk to an advisor</a>
            </div>
          </div>
        ) : (
          <>
            {featured && <Featured l={featured} />}
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
              {rest.map((l, i) => <Card key={l.id} l={l} wide={i % 5 < 2} eager={!featured && i < 2} />)}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function Stats({ l, light = false }: { l: Listing; light?: boolean }) {
  const sep = <span className={`h-3 w-px ${light ? "bg-white/30" : "bg-ink/15"}`} />;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span>{l.beds === 0 ? "Studio" : `${l.beds} bed`}</span>{sep}
      <span>{l.baths} bath</span>{sep}
      <span>{l.sqft.toLocaleString("en-US")} sq ft</span>
    </div>
  );
}

function Featured({ l }: { l: Listing }) {
  return (
    <Link href={`/properties/${l.id}`} className="group mt-6 grid overflow-hidden rounded-[1.5rem] bg-ink text-paper lg:grid-cols-[7fr_5fr]">
      <div className="relative aspect-[16/11] overflow-hidden lg:aspect-auto lg:min-h-[34rem]">
        <Image src={img(l.photos[0])} alt={`${l.name}, ${l.community}`} fill priority={false} sizes="(min-width:1024px) 58vw, 100vw" className="object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 hidden gap-3 sm:flex">
          {l.photos.slice(1, 4).map((p) => (
            <span key={p} className="relative h-20 w-28 overflow-hidden rounded-xl border border-white/40">
              <Image src={img(p)} alt="" fill sizes="112px" className="object-cover" />
            </span>
          ))}
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-[#f1dcb4] px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-ink">Featured · {l.tags[2] ?? l.type}</span>
      </div>
      <div className="flex flex-col justify-between gap-8 p-7 md:p-10">
        <div>
          <p className="text-[0.66rem] uppercase tracking-[0.24em] text-[#f1dcb4]">{l.community} · {l.type}</p>
          <h3 className="display mt-3 text-[clamp(2.4rem,4.2vw,4rem)] leading-[0.95]">{l.name}</h3>
          <p className="mt-2 text-sm text-paper/60">{l.building} · by {l.developer}</p>
          <p className="mt-6 max-w-md leading-relaxed text-paper/80">{l.blurb}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {l.tags.map((t) => <li key={t} className="rounded-full border border-white/20 px-3 py-1 text-xs text-paper/85">{t}</li>)}
          </ul>
        </div>
        <div>
          <div className="text-paper/85"><Stats l={l} light /></div>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="text-[0.62rem] uppercase tracking-[0.2em] text-paper/50">Price</p>
              <p className="display text-4xl">{fmtAedShort(l.priceAed)}</p>
            </div>
            <span className="btn btn-light">Explore in 3D →</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function Card({ l, wide, eager }: { l: Listing; wide: boolean; eager: boolean }) {
  const rooms = l.levels.reduce((n, lv) => n + lv.rooms.length, 0);
  return (
    <li className={wide ? "lg:col-span-3" : "lg:col-span-2"}>
      <Link href={`/properties/${l.id}`} className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border hairline bg-card transition-shadow duration-500 hover:shadow-[0_28px_70px_-34px_rgba(29,27,24,0.5)]">
        <div className={`relative overflow-hidden ${wide ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
          <Image src={img(l.photos[0])} alt={`${l.name}, ${l.community}`} fill loading={eager ? "eager" : "lazy"} sizes={wide ? "(min-width:1024px) 48vw, (min-width:640px) 48vw, 100vw" : "(min-width:1024px) 31vw, (min-width:640px) 48vw, 100vw"} className="object-cover transition-all duration-[1200ms] ease-out group-hover:scale-105 group-hover:opacity-0" />
          {/* hover reveals the interior */}
          <Image src={img(l.photos[1])} alt="" fill loading="lazy" sizes={wide ? "48vw" : "31vw"} className="scale-105 object-cover opacity-0 transition-all duration-[1200ms] ease-out group-hover:scale-100 group-hover:opacity-100" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-card/90 px-3 py-1 text-[0.6rem] uppercase tracking-[0.16em] text-ink backdrop-blur">{l.status}</span>
            <span className="rounded-full bg-ink/80 px-3 py-1 text-[0.6rem] uppercase tracking-[0.16em] text-paper backdrop-blur">{l.tags[0]}</span>
          </div>
          <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[0.62rem] text-white backdrop-blur">◱ {l.photos.length} · 3D</span>
          <p className="absolute bottom-3 left-4 text-[0.62rem] uppercase tracking-[0.2em] text-white/85">by {l.developer}</p>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="text-[0.66rem] uppercase tracking-[0.2em] text-gold">{l.community} · {l.type}</p>
          <h3 className={`display mt-2 leading-tight text-ink ${wide ? "text-[2.2rem]" : "text-[1.85rem]"}`}>{l.name}</h3>
          <p className="mt-1 truncate text-sm text-muted">{l.view}</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {l.tags.slice(1).map((t) => <li key={t} className="rounded-full bg-sand px-2.5 py-1 text-[0.68rem] text-ink/80">{t}</li>)}
          </ul>
          <div className="mt-4 border-t hairline pt-4 text-ink"><Stats l={l} /></div>
          <div className="mt-auto flex items-end justify-between gap-3 pt-5">
            <div>
              <p className="display text-2xl text-ink">{fmtAedShort(l.priceAed)}</p>
              <p className="text-[0.68rem] text-muted">Est. gross yield {l.yieldPct.toFixed(1)}% · {l.handover}</p>
            </div>
            <span className="text-[0.68rem] uppercase tracking-[0.16em] text-gold transition-transform group-hover:translate-x-1">{rooms} rooms in 3D →</span>
          </div>
        </div>
      </Link>
    </li>
  );
}
