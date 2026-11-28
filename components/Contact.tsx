import Booking from "./booking/Booking";

export default function Contact() {
  return (
    <section id="booking" aria-labelledby="book-title" className="bg-paper pt-24 md:pt-32">
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <div className="max-w-3xl">
          <p className="eyebrow">Book a viewing</p>
          <h2 id="book-title" className="display mt-4 text-[clamp(2.6rem,6.5vw,5.4rem)] text-ink">
            See it <em className="italic text-gold">in person.</em>
          </h2>
          <p className="mt-5 max-w-lg leading-relaxed text-muted">Pick a property, a day and a time. We&apos;ll meet you at the property, at our Downtown gallery, or on a live video call.</p>
        </div>
        <div className="mt-12">
          <Booking />
        </div>
      </div>
      <Footer />
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-paper md:mt-32">
      <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-14 md:grid-cols-[2fr_1fr_1fr] md:px-10">
        <div>
          <p className="display text-3xl tracking-[0.12em]">AURELIAN</p>
          <p className="mt-3 max-w-xs text-sm text-paper/60">Private residences in Dubai — explored in 3D, viewed in person.</p>
        </div>
        <nav aria-label="Footer" className="text-sm">
          <p className="mb-4 text-[0.7rem] uppercase tracking-[0.24em] text-gold-soft">Explore</p>
          <ul className="space-y-1">
            {[["/#about", "About"], ["/#listings", "Properties"], ["/#booking", "Book a viewing"]].map(([h, l]) => (
              <li key={h}><a href={h} className="inline-block py-1.5 text-paper/80 hover:text-white">{l}</a></li>
            ))}
          </ul>
        </nav>
        <div className="text-sm">
          <p className="mb-4 text-[0.7rem] uppercase tracking-[0.24em] text-gold-soft">Gallery</p>
          <p className="py-1.5 text-paper/80">Downtown Dubai, UAE</p>
          <p className="py-1.5 text-paper/80">Mon–Sat · 10:00–19:00</p>
        </div>
      </div>
      <p className="border-t border-paper/10 px-5 py-6 text-center text-xs leading-relaxed text-paper/50 md:px-10">
        © 2026 Aurelian — a fictional brokerage. Listings, prices and layouts are demonstration content. Aerial footage: Pexels. 360° photography: Poly Haven (CC0). Real Dubai listings require a DLD/RERA permit number.
      </p>
    </footer>
  );
}
