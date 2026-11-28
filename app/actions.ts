"use server";

import { SLOTS, bookableDates, isSlotInFuture, seededTaken, validateBooking, type BookingState, type BookingValues } from "@/lib/booking";

/**
 * DEMO BACKEND. Bookings are kept in this server process's memory only — they are NOT
 * emailed or persisted, and they vanish on restart. Double-booking is prevented within
 * that memory store so the slot logic is real. Swap `store` for a database + email to go live.
 */
const g = globalThis as unknown as { __aurelianBookings?: Map<string, string> };
const store = (g.__aurelianBookings ??= new Map<string, string>());

export async function getTakenSlots(date: string): Promise<string[]> {
  if (!bookableDates().includes(date)) return [...SLOTS];
  return SLOTS.filter((s) => seededTaken(date, s) || store.has(`${date}|${s}`) || !isSlotInFuture(date, s));
}

export async function bookViewing(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const get = (k: string) => (typeof formData.get(k) === "string" ? (formData.get(k) as string) : "");
  const values: BookingValues = {
    unit: get("unit"), mode: get("mode"), date: get("date"), slot: get("slot"),
    name: get("name").trim(), email: get("email").trim(), phone: get("phone").trim(), notes: get("notes").trim(),
  };
  if (get("website")) return { status: "success", errors: {}, values, message: "", ref: "AUR-0000" }; // honeypot

  const errors = validateBooking(values);
  if (Object.keys(errors).length) return { status: "error", errors, values, message: "Please fix the highlighted fields." };

  const key = `${values.date}|${values.slot}`;
  if (seededTaken(values.date, values.slot) || store.has(key)) {
    return { status: "error", errors: { slot: "Sorry — that time was just taken. Please pick another slot." }, values, message: "That slot is no longer available." };
  }
  store.set(key, values.email);
  const ref = `AUR-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  return {
    status: "success", errors: {}, values, ref,
    message: "Your slot is reserved in this demo. No email was sent and nothing was saved permanently — connect a database and email service to go live.",
  };
}
