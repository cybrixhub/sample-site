import Image from "next/image";

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="bg-paper py-24 md:py-36">
      <div className="mx-auto grid max-w-[1500px] gap-14 px-5 md:px-10 lg:grid-cols-[6fr_5fr] lg:items-center lg:gap-24">
        <div className="reveal">
          <p className="eyebrow">About Aurelian</p>
          <h2 id="about-title" className="display mt-5 text-[clamp(2.4rem,5.6vw,4.8rem)] text-ink">
            We curate Dubai&apos;s most considered homes — <em className="italic text-gold">and let you walk through every one</em> before you visit.
          </h2>
          <p className="mt-8 max-w-xl leading-relaxed text-muted">
            Every residence we list has been visited, measured and modelled by our team. Explore it as an architectural 3D model, step into each room in 360°, then book a private viewing with one advisor who handles everything — from offer to title deed and Golden Visa.
          </p>
          <dl className="mt-12 grid max-w-xl grid-cols-3 gap-6 border-t hairline pt-8">
            {[["AED 2.4B", "Transacted"], ["640+", "Homes placed"], ["12 yrs", "In Dubai"]].map(([n, l]) => (
              <div key={l}>
                <dd className="display text-3xl text-ink md:text-4xl">{n}</dd>
                <dt className="mt-1 text-[0.68rem] uppercase tracking-[0.2em] text-muted">{l}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[0.7rem] text-muted">Figures are demonstration content.</p>
        </div>
        <div className="reveal relative grid grid-cols-5 gap-4">
          <div className="relative col-span-3 aspect-[3/4] overflow-hidden rounded-[1.5rem]">
            <Image src="/photos/dubai-aerial.jpg" alt="Downtown Dubai from above, with the Burj Khalifa" fill loading="lazy" sizes="(min-width:1024px) 25vw, 60vw" className="object-cover" />
          </div>
          <div className="col-span-2 flex flex-col gap-4 pt-16">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[1.5rem]">
              <Image src="/photos/living-white.jpg" alt="Bright, open-plan living room" fill loading="lazy" sizes="(min-width:1024px) 16vw, 40vw" className="object-cover" />
            </div>
            <p className="text-sm leading-relaxed text-muted">One advisor, end to end. Viewings in person or on a live video call.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
