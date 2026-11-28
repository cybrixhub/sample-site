import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { Footer } from "@/components/Contact";
import PropertyExperience from "@/components/property/PropertyExperience";
import { LISTINGS, LISTING_BY_ID, roomArea } from "@/lib/listings";
import { DLD_ADMIN_AED, DLD_PCT, PLANS, fmtAed, fmtAedShort } from "@/lib/units";

export function generateStaticParams() {
  return LISTINGS.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/properties/[id]">): Promise<Metadata> {
  const { id } = await params;
  const l = LISTING_BY_ID.get(id);
  return l
    ? { title: `${l.name} — ${l.community} | Aurelian`, description: `${l.type}, ${l.beds === 0 ? "studio" : `${l.beds} bed`}, ${l.sqft.toLocaleString("en-US")} sq ft. Explore it in 3D and 360°.` }
    : { title: "Property not found | Aurelian" };
}

export default async function PropertyPage({ params }: PageProps<"/properties/[id]">) {
  const { id } = await params;
  const l = LISTING_BY_ID.get(id);
  if (!l) notFound();

  const plan = PLANS[0];
  const total = l.levels.reduce((n, lv) => n + lv.rooms.reduce((s, r) => s + roomArea(r), 0), 0);
  const others = LISTINGS.filter((x) => x.id !== l.id).slice(0, 3);

  return (
    <>
      <Header />
      <main className="bg-paper pt-16 md:pt-[4.5rem]">
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <nav aria-label="Breadcrumb" className="pt-6 text-sm text-muted">
            <Link href="/#listings" className="hover:text-ink">← All properties</Link>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow">{l.community} · {l.type} · {l.status}</p>
              <h1 className="display mt-3 text-[clamp(2.6rem,6vw,5.2rem)] text-ink">{l.name}</h1>
              <p className="mt-2 text-muted">{l.building}</p>
            </div>
            <div className="flex flex-col gap-3 lg:items-end">
              <p className="display text-4xl text-ink">{fmtAed(l.priceAed)}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href={`/?property=${l.id}#booking`} className="btn btn-solid">Book a viewing</Link>
                <a href="#details" className="btn">Details & payment plan</a>
              </div>
            </div>
          </div>

          {/* photo gallery */}
          <div className="mt-8 grid gap-3 md:grid-cols-[2fr_1fr] md:grid-rows-2">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem] md:row-span-2 md:aspect-auto md:min-h-[30rem]">
              <Image src={`/photos/${l.photos[0]}.jpg`} alt={`${l.name} — ${l.view}`} fill priority sizes="(min-width:768px) 66vw, 100vw" className="object-cover" />
              <ul className="absolute left-4 top-4 flex flex-wrap gap-2">
                {l.tags.map((t) => <li key={t} className="rounded-full bg-card/90 px-3 py-1 text-[0.62rem] uppercase tracking-[0.16em] text-ink backdrop-blur">{t}</li>)}
              </ul>
            </div>
            {l.photos.slice(1, 3).map((ph) => (
              <div key={ph} className="relative hidden overflow-hidden rounded-[1.5rem] md:block">
                <Image src={`/photos/${ph}.jpg`} alt={`${l.name} interior`} fill sizes="33vw" className="object-cover" />
              </div>
            ))}
          </div>
          <p className="mt-2 text-[0.7rem] text-muted">Photography: Pexels (illustrative). Developer: {l.developer}.</p>

          <div className="mt-12">
            <h2 className="display text-4xl text-ink">Walk through it</h2>
            <p className="mt-2 max-w-xl text-muted">Turn the 3D model to any angle, choose a level, tap a room — then step inside in 360°.</p>
            <div className="mt-6"><PropertyExperience listing={l} /></div>
          </div>

          <section id="details" aria-label="Property details" className="mt-16 grid gap-10 pb-8 lg:grid-cols-[7fr_5fr] lg:gap-16">
            <div>
              <h2 className="display text-4xl text-ink">About this home</h2>
              <p className="mt-4 max-w-2xl leading-relaxed text-muted">{l.blurb}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {l.features.map((f) => <li key={f} className="rounded-full border hairline bg-card px-4 py-2 text-sm text-ink">{f}</li>)}
              </ul>

              <h3 className="display mt-12 text-3xl text-ink">Room schedule</h3>
              {l.levels.map((lv) => (
                <div key={lv.name} className="mt-5">
                  <p className="text-[0.7rem] uppercase tracking-[0.2em] text-gold">{lv.name}</p>
                  <ul className="mt-2 divide-y divide-ink/10 border-y hairline">
                    {lv.rooms.map((r) => (
                      <li key={r.id} className="flex items-center justify-between py-3 text-sm">
                        <span className="text-ink">{r.name}</span>
                        <span className="tabular-nums text-muted">{roomArea(r)} m² · {r.w.toFixed(1)} × {r.d.toFixed(1)} m</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <p className="mt-3 text-xs text-muted">Approx. {total} m² across {l.levels.length} level{l.levels.length > 1 ? "s" : ""}. Layout is illustrative.</p>
            </div>

            <aside className="h-fit rounded-[1.5rem] border hairline bg-card p-6 md:p-8">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
                {[
                  ["Bedrooms", l.beds === 0 ? "Studio" : String(l.beds)], ["Bathrooms", String(l.baths)],
                  ["Built-up area", `${l.sqft.toLocaleString("en-US")} sq ft`], ["Price / sq ft", fmtAed(l.priceAed / l.sqft)],
                  ["Status", l.status], ["Handover", l.handover], ["View", l.view], ["Est. gross yield", `${l.yieldPct.toFixed(1)}%`],
                ].map(([k, v]) => (
                  <div key={k}><dt className="text-[0.66rem] uppercase tracking-[0.2em] text-muted">{k}</dt><dd className="mt-1 text-ink">{v}</dd></div>
                ))}
              </dl>
              <div className="mt-8 border-t hairline pt-6">
                <p className="text-[0.7rem] uppercase tracking-[0.2em] text-gold">Payment plan · {plan.name}</p>
                <ul className="mt-3 space-y-2 text-sm">
                  {plan.parts.map((p) => (
                    <li key={p.label} className="flex justify-between gap-4"><span className="text-muted">{p.pct}% · {p.label}</span><span className="tabular-nums text-ink">{fmtAed((l.priceAed * p.pct) / 100)}</span></li>
                  ))}
                  <li className="flex justify-between gap-4 border-t hairline pt-2"><span className="text-muted">DLD fee (4%) + admin</span><span className="tabular-nums text-ink">{fmtAed(l.priceAed * DLD_PCT + DLD_ADMIN_AED)}</span></li>
                </ul>
                <p className="mt-3 text-xs text-muted">Illustrative only; final terms in the Sales &amp; Purchase Agreement.</p>
              </div>
              <Link href={`/?property=${l.id}#booking`} className="btn btn-solid mt-8 w-full">Book a viewing</Link>
            </aside>
          </section>

          <section aria-labelledby="more-title" className="border-t hairline py-16">
            <h2 id="more-title" className="display text-4xl text-ink">More properties</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-3">
              {others.map((o) => (
                <li key={o.id}>
                  <Link href={`/properties/${o.id}`} className="group block overflow-hidden rounded-[1.25rem] border hairline bg-card">
                    <div className="relative aspect-[4/3] overflow-hidden"><Image src={`/photos/${o.photos[0]}.jpg`} alt="" fill loading="lazy" sizes="(min-width:640px) 31vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                    <div className="p-4"><p className="text-[0.64rem] uppercase tracking-[0.2em] text-gold">{o.community}</p><p className="display mt-1 text-2xl text-ink">{o.name}</p><p className="mt-1 text-sm text-muted">{fmtAedShort(o.priceAed)}</p></div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <Footer />
      </main>
    </>
  );
}
