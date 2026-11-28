import { LISTINGS as UNITS } from "./listings";

export const SLOTS = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"] as const;
export const DAYS_AHEAD = 14;
export const MODES = [
  { id: "gallery", label: "At the Sales Gallery", note: "Downtown Dubai · 45 min · includes the 3D scale model" },
  { id: "video", label: "Live video call", note: "Anywhere in the world · 30 min · with a property advisor" },
] as const;
export type ModeId = (typeof MODES)[number]["id"];

const DUBAI_OFFSET_MS = 4 * 3600 * 1000; // UTC+4, no DST

/** Dubai wall-clock "now" expressed as a UTC Date (read it with getUTC*). */
export const dubaiNow = (now = Date.now()) => new Date(now + DUBAI_OFFSET_MS);
export const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Sales Gallery is closed on Sundays. */
export const isOpenDay = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() !== 0;

export function bookableDates(now = Date.now()): string[] {
  const base = dubaiNow(now);
  const out: string[] = [];
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const s = ymd(d);
    if (isOpenDay(s)) out.push(s);
  }
  return out;
}

/** Slot must start at least 2 hours from now (Dubai time). */
export function isSlotInFuture(date: string, slot: string, now = Date.now()) {
  const start = Date.parse(`${date}T${slot}:00Z`) - DUBAI_OFFSET_MS;
  return start - now >= 2 * 3600 * 1000;
}

/** Deterministic "already taken" pattern so the demo calendar feels real. */
export function seededTaken(date: string, slot: string) {
  let h = 2166136261;
  for (const c of `${date}|${slot}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 100) < 28;
}

export interface BookingValues {
  unit: string;
  mode: string;
  date: string;
  slot: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
}
export type BookingErrors = Partial<Record<keyof BookingValues, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9\s\-()]{6,17}$/;

export function validateDetails(v: Pick<BookingValues, "name" | "email" | "phone" | "notes">): BookingErrors {
  const e: BookingErrors = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!v.email.trim()) e.email = "Please enter your email so we can send the confirmation.";
  else if (!EMAIL.test(v.email.trim())) e.email = "That email doesn't look right — check for a missing @ or domain.";
  if (!v.phone.trim()) e.phone = "Please enter a phone number (with country code, e.g. +971 50 123 4567).";
  else if (!PHONE.test(v.phone.trim())) e.phone = "Use digits with an optional + country code, e.g. +971 50 123 4567.";
  if (v.notes.length > 600) e.notes = "Please keep notes under 600 characters.";
  return e;
}

export function validateBooking(v: BookingValues, now = Date.now()): BookingErrors {
  const e = validateDetails(v);
  if (!UNITS.some((u) => u.id === v.unit)) e.unit = "Please choose a residence.";
  if (!MODES.some((m) => m.id === v.mode)) e.mode = "Please choose how you'd like to view.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !bookableDates(now).includes(v.date)) e.date = "Please pick an available date within the next two weeks (we're closed Sundays).";
  else if (!(SLOTS as readonly string[]).includes(v.slot)) e.slot = "Please pick a time.";
  else if (!isSlotInFuture(v.date, v.slot, now)) e.slot = "That time has passed or is too soon — please pick a later slot.";
  return e;
}

export interface BookingState {
  status: "idle" | "success" | "error";
  errors: BookingErrors;
  message?: string;
  ref?: string;
  values?: BookingValues;
}
export const EMPTY_BOOKING: BookingState = { status: "idle", errors: {} };

/** Real .ics calendar file for the confirmed viewing (times in Dubai, UTC+4). */
export function buildIcs(v: BookingValues, ref: string, unitName: string, modeLabel: string) {
  const [y, mo, d] = v.date.split("-");
  const [hh] = v.slot.split(":");
  const startUtcH = Number(hh) - 4;
  const dt = (h: number) => `${y}${mo}${d}T${String(h).padStart(2, "0")}0000Z`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aurelian//Viewing//EN", "BEGIN:VEVENT",
    `UID:${ref}@aurelian.demo`, `DTSTAMP:${dt(0)}`, `DTSTART:${dt(startUtcH)}`, `DTEND:${dt(startUtcH + 1)}`,
    `SUMMARY:Viewing — ${unitName}, Aurelian Tower`, `DESCRIPTION:${modeLabel}. Demo reference ${ref}.`,
    "LOCATION:Aurelian Sales Gallery\\, Downtown Dubai", "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
