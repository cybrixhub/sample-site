"use client";

import { useActionState, useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { bookViewing, getTakenSlots } from "@/app/actions";
import { EMPTY_BOOKING, MODES, SLOTS, bookableDates, buildIcs, dubaiNow, validateDetails, ymd, type BookingErrors, type BookingState } from "@/lib/booking";
import { LISTINGS as UNITS } from "@/lib/listings";
import { fmtAedShort } from "@/lib/units";

const STEPS = ["Residence", "Date & time", "Your details", "Confirm"] as const;
const input = "field placeholder:text-muted/60";
const lbl = "text-[0.7rem] uppercase tracking-[0.2em] text-muted";

const fmtDay = (d: string) => {
  const dt = new Date(`${d}T00:00:00Z`);
  return { wd: dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }), day: dt.getUTCDate(), mo: dt.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) };
};
const fmtLong = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const noop = () => () => {};
export default function Booking() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  // "?property=<id>" from a listing page preselects the residence (client-only, so hydration stays stable)
  const fromUrl = useSyncExternalStore(noop, () => new URLSearchParams(location.search).get("property"), () => null);
  // "Book" from a tower walkthrough preselects that building's listing
  useEffect(() => {
    const on = (e: Event) => setPicked((e as CustomEvent<string>).detail);
    window.addEventListener("aurelian:book", on);
    return () => window.removeEventListener("aurelian:book", on);
  }, []);
  const unit = picked ?? (fromUrl && UNITS.some((u) => u.id === fromUrl) ? fromUrl : UNITS[0].id);
  return <Wizard key={round} unit={unit} setUnit={setPicked} again={() => setRound((r) => r + 1)} />;
}

function Wizard({ unit, setUnit, again }: { unit: string; setUnit: (u: string) => void; again: () => void }) {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<string>(MODES[0].id);
  const [picked, setPicked] = useState({ date: "", slot: "" });
  const [takenFor, setTakenFor] = useState<{ date: string; list: string[] } | null>(null);
  const [slotError, setSlotError] = useState("");
  const [details, setDetails] = useState({ name: "", email: "", phone: "", notes: "" });
  const [detailErrors, setDetailErrors] = useState<BookingErrors>({});
  const [loadingSlots, startSlots] = useTransition();

  // "today" in Dubai is only known on the client; the server snapshot is empty so hydration matches.
  const today = useSyncExternalStore(() => () => {}, () => ymd(dubaiNow()), () => "");
  const dates = useMemo(() => (today ? bookableDates() : []), [today]);
  const date = picked.date || dates[0] || "";
  const slot = picked.date === date || (!picked.date && date) ? picked.slot : "";
  const taken = takenFor?.date === date ? takenFor.list : null;

  const [state, action, pending] = useActionState(async (prev: BookingState, fd: FormData) => {
    const r = await bookViewing(prev, fd);
    if (r.status === "error" && r.errors.slot) {
      // slot was taken while the visitor was filling in details: back to step 2 with fresh availability
      setStep(1);
      setSlotError(r.errors.slot);
      setPicked({ date: r.values?.date ?? date, slot: "" });
      setTakenFor({ date: r.values?.date ?? date, list: await getTakenSlots(r.values?.date ?? date) });
    }
    return r;
  }, EMPTY_BOOKING);

  const u = UNITS.find((x) => x.id === unit) ?? UNITS[0];
  const m = MODES.find((x) => x.id === mode) ?? MODES[0];

  // Availability for the chosen day comes from the server (single source of truth, includes live bookings).
  useEffect(() => {
    if (!date) return;
    let live = true;
    startSlots(async () => {
      const list = await getTakenSlots(date);
      if (live) setTakenFor({ date, list });
    });
    return () => { live = false; };
  }, [date]);

  const stepOk = useMemo(() => [!!unit && !!mode, !!date && !!slot, true, true], [unit, mode, date, slot]);

  const next = () => {
    if (step === 2) {
      const e = validateDetails(details);
      setDetailErrors(e);
      if (Object.keys(e).length) return;
    }
    setStep((s) => Math.min(3, s + 1));
  };

  if (state.status === "success" && state.values) {
    const v = state.values;
    const ics = () => {
      const blob = new Blob([buildIcs(v, state.ref ?? "AUR", u.name, m.label)], { type: "text/calendar" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `aurelian-viewing-${v.date}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    return (
      <div role="status" className="rounded-[1.5rem] border border-gold/50 bg-card p-8 md:p-12">
        <p className="eyebrow">Viewing reserved · demo</p>
        <h3 className="display mt-3 text-4xl md:text-6xl">See you on {fmtLong(v.date)}, {v.name.split(" ")[0]}.</h3>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          {[["Residence", `${u.name} · ${u.type}`], ["When", `${fmtLong(v.date)} at ${v.slot} (Dubai time)`], ["Format", m.label], ["Demo reference", state.ref ?? ""]].map(([k, val]) => (
            <div key={k}><dt className={lbl}>{k}</dt><dd className="mt-1 text-ink">{val}</dd></div>
          ))}
        </dl>
        <p className="mt-6 max-w-xl text-sm text-muted">{state.message}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" className="btn btn-solid" onClick={ics}>Add to calendar (.ics)</button>
          <button type="button" className="btn" onClick={again}>Book another viewing</button>
        </div>
      </div>
    );
  }

  const errs = state.status === "error" ? state.errors : {};

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
      <div>
        <ol className="flex gap-2" aria-label="Booking steps">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1" aria-current={i === step ? "step" : undefined}>
              <span className={`block h-0.5 ${i <= step ? "bg-gold" : "bg-ink/10"}`} />
              <span className={`mt-2 block text-[0.62rem] uppercase tracking-[0.16em] ${i === step ? "text-gold" : "text-muted"}`}>
                <span className="tabular-nums">{i + 1}</span> <span className="hidden sm:inline">{s}</span>
              </span>
            </li>
          ))}
        </ol>

        <form action={action} noValidate className="mt-8" onSubmit={(e) => { if (step !== 3) e.preventDefault(); }}>
          {/* hidden fields carry every step's value to the server action */}
          <input type="hidden" name="unit" value={unit} />
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="slot" value={slot} />
          <input type="hidden" name="name" value={details.name} />
          <input type="hidden" name="email" value={details.email} />
          <input type="hidden" name="phone" value={details.phone} />
          <input type="hidden" name="notes" value={details.notes} />
          <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>

          {step === 0 && (
            <div className="grid gap-8">
              <fieldset>
                <legend className={lbl}>Which residence?</legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {UNITS.map((x) => (
                    <label key={x.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 ${x.id === unit ? "border-ink bg-ink/5" : "border-ink/10 hover:border-ink/40"}`}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="unit-choice" checked={x.id === unit} onChange={() => setUnit(x.id)} className="accent-[var(--gold)]" />
                        <span><span className="display block text-xl leading-tight">{x.name}</span><span className="text-xs text-muted">{x.type}</span></span>
                      </span>
                      <span className="text-sm tabular-nums text-gold">{fmtAedShort(x.priceAed)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className={lbl}>How would you like to view?</legend>
                <div className="mt-3 grid gap-2">
                  {MODES.map((x) => (
                    <label key={x.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${x.id === mode ? "border-ink bg-ink/5" : "border-ink/10 hover:border-ink/40"}`}>
                      <input type="radio" name="mode-choice" checked={x.id === mode} onChange={() => setMode(x.id)} className="mt-1 accent-[var(--gold)]" />
                      <span><span className="display block text-xl">{x.label}</span><span className="text-xs text-muted">{x.note}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-8">
              <fieldset>
                <legend className={lbl}>Pick a day (Dubai time · closed Sundays)</legend>
                <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
                  {dates.length === 0 && <span className="text-sm text-muted">Loading dates…</span>}
                  {dates.map((d) => {
                    const f = fmtDay(d);
                    return (
                      <button key={d} type="button" aria-pressed={d === date} onClick={() => { setPicked({ date: d, slot: "" }); setSlotError(""); }}
                        className={`flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-xl border ${d === date ? "border-gold bg-ink text-paper" : "border-ink/15 hover:border-gold"}`}>
                        <span className="text-[0.6rem] uppercase tracking-[0.16em]">{f.wd}</span>
                        <span className="display text-2xl leading-none">{f.day}</span>
                        <span className="text-[0.6rem] uppercase tracking-[0.16em]">{f.mo}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset>
                <legend className={lbl}>Pick a time {loadingSlots && <span className="ml-2 normal-case tracking-normal text-gold">checking availability…</span>}</legend>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {SLOTS.map((s) => {
                    const off = taken === null || taken.includes(s);
                    return (
                      <button key={s} type="button" disabled={off} aria-pressed={s === slot} onClick={() => { setPicked({ date, slot: s }); setSlotError(""); }}
                        className={`min-h-12 rounded-xl border text-sm tabular-nums ${s === slot ? "border-gold bg-ink text-paper" : off ? "cursor-not-allowed border-ink/10 text-ink/25 line-through" : "border-ink/15 hover:border-gold"}`}>
                        {s}
                      </button>
                    );
                  })}
                </div>
                {taken && taken.length === SLOTS.length && <p className="mt-3 text-sm text-muted">Fully booked this day — please pick another.</p>}
                {(slotError || errs.slot) && <p role="alert" className="mt-3 text-sm text-red-700">{slotError || errs.slot}</p>}
              </fieldset>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-6">
              <div>
                <label htmlFor="b-name" className={lbl}>Full name</label>
                <input id="b-name" type="text" autoComplete="name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} aria-invalid={!!detailErrors.name} className={input} />
                {detailErrors.name && <p className="mt-2 text-sm text-red-700">{detailErrors.name}</p>}
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="b-email" className={lbl}>Email</label>
                  <input id="b-email" type="email" autoComplete="email" value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} aria-invalid={!!detailErrors.email} className={input} />
                  {detailErrors.email && <p className="mt-2 text-sm text-red-700">{detailErrors.email}</p>}
                </div>
                <div>
                  <label htmlFor="b-phone" className={lbl}>Phone / WhatsApp</label>
                  <input id="b-phone" type="tel" autoComplete="tel" placeholder="+971 50 123 4567" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} aria-invalid={!!detailErrors.phone} className={input} />
                  {detailErrors.phone && <p className="mt-2 text-sm text-red-700">{detailErrors.phone}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="b-notes" className={lbl}>Anything we should prepare? (optional)</label>
                <textarea id="b-notes" rows={3} maxLength={620} value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} aria-invalid={!!detailErrors.notes} className={`${input} py-3`} />
                {detailErrors.notes && <p className="mt-2 text-sm text-red-700">{detailErrors.notes}</p>}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              {state.status === "error" && <p role="alert" className="mb-5 border border-red-400/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">{state.message}</p>}
              <dl className="grid gap-4 rounded-[1.25rem] border hairline bg-card p-6 sm:grid-cols-2">
                {[["Residence", `${u.name} · ${u.type}`], ["Format", m.label], ["When", `${fmtLong(date)}, ${slot} (Dubai time)`], ["Name", details.name], ["Email", details.email], ["Phone", details.phone]].map(([k, v]) => (
                  <div key={k}><dt className={lbl}>{k}</dt><dd className="mt-1 break-words text-ink">{v}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-muted">Demo: confirming reserves the slot in server memory only. Nothing is emailed.</p>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            <button type="button" className="btn" disabled={step === 0 || pending} onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</button>
            {step < 3 ? (
              <button type="button" className="btn btn-solid" disabled={!stepOk[step]} onClick={next}>Continue</button>
            ) : (
              <button type="submit" className="btn btn-solid" disabled={pending}>{pending ? "Reserving…" : "Confirm viewing"}</button>
            )}
          </div>
        </form>
      </div>

      <aside className="h-fit rounded-[1.25rem] border hairline bg-card p-6 lg:sticky lg:top-24" aria-label="Your selection">
        <p className="eyebrow">Your viewing</p>
        <p className="display mt-3 text-3xl">{u.name}</p>
        <p className="text-sm text-muted">{u.type} · {u.sqft.toLocaleString("en-US")} sq ft</p>
        <p className="display mt-3 text-2xl tabular-nums text-gold">{fmtAedShort(u.priceAed)}</p>
        <hr className="my-5 border-ink/10" />
        <p className="text-sm text-ink/80">{m.label}</p>
        <p className="mt-1 text-sm text-ink/80">{date && slot ? `${fmtLong(date)} · ${slot}` : "Choose a date and time"}</p>
      </aside>
    </div>
  );
}
