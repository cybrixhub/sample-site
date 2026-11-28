"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "/#about", label: "About" },
  { href: "/#listings", label: "Properties" },
  { href: "/#towers", label: "Apartments" },
  { href: "/#booking", label: "Book a viewing" },
] as const;

/** Transparent over the dark cinematic hero, solid ivory everywhere else. */
export default function Header({ overHero = false }: { overHero?: boolean }) {
  const [onHero, setOnHero] = useState(overHero);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!overHero) return;
    const hero = document.getElementById("top");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setOnHero(e.isIntersecting), { rootMargin: "0px 0px -100% 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, [overHero]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); menuBtn.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = prev; };
  }, [open]);

  const dark = onHero && !open;
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${dark ? "bg-transparent text-white" : "border-b hairline bg-paper text-ink shadow-[0_1px_0_rgba(0,0,0,0.02)]"}`}>
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between px-5 md:h-[4.5rem] md:px-10">
        <Link href="/" className="display text-2xl tracking-[0.12em]" onClick={() => setOpen(false)}>AURELIAN</Link>
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-9">
            {LINKS.slice(0, 3).map((l) => (
              <li key={l.href}><Link href={l.href} className="py-2 text-[0.72rem] uppercase tracking-[0.22em] opacity-80 transition-opacity hover:opacity-100">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/#booking" className={`btn hidden !min-h-10 md:inline-flex ${dark ? "btn-light" : "btn-solid"}`}>Book a viewing</Link>
          <button ref={menuBtn} type="button" className="flex h-11 w-11 flex-col items-center justify-center gap-[6px] md:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
            <span className={`h-px w-6 bg-current transition-transform duration-300 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
            <span className={`h-px w-6 bg-current transition-transform duration-300 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
          </button>
        </div>
      </div>
      <div id="mobile-menu" hidden={!open} className="h-[calc(100dvh-4rem)] bg-paper px-5 pt-8 md:hidden">
        <ul>
          {LINKS.map((l) => (
            <li key={l.href} className="border-b hairline">
              <Link href={l.href} onClick={() => setOpen(false)} className="display flex min-h-16 items-center justify-between text-4xl text-ink">{l.label}<span className="text-gold" aria-hidden>→</span></Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
