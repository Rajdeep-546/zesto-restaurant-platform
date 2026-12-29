"use client";

import { useState } from "react";
import { CalendarDays, Users, Clock, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn } from "@/lib/utils";
import type { RestaurantTable } from "@/lib/types";

const TIME_SLOTS = ["12:30 PM", "01:30 PM", "06:30 PM", "07:30 PM", "08:00 PM", "08:30 PM", "09:15 PM"];
const ZONES: RestaurantTable["zone"][] = ["Indoor AC", "Courtyard Garden", "Window Booth", "Family Lounge"];

export default function ReservationPage() {
  const { data, refresh } = useZestoData();
  const [customerName, setCustomerName] = useState("Aarav Mehta");
  const [customerPhone, setCustomerPhone] = useState("+91 98450 99887");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState("08:00 PM");
  const [guests, setGuests] = useState(4);
  const [zone, setZone] = useState<RestaurantTable["zone"]>("Courtyard Garden");
  const [occasion, setOccasion] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const reservations = data?.reservations ?? [];

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName,
        customerPhone,
        date,
        timeSlot,
        guests,
        seatingPreference: zone,
        occasion,
        notes,
      }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      toast.error(json.error || "Could not book table.");
      return;
    }
    setConfirmedRef(json.reservation.referenceCode);
    toast.success(`Table ${json.reservation.tableLabel} confirmed! Ref: ${json.reservation.referenceCode}`);
    refresh();
  };

  const handleCancel = async (id: string) => {
    await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "cancelled" }),
    });
    toast("Reservation cancelled");
    refresh();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-28 space-y-10">
      <div className="rounded-[2.5rem] bg-leaf text-cream p-8 sm:p-10 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-mango/25" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-mango text-charcoal px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5" /> Live Table Availability
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight">
          Book a Table at ZESTO
        </h1>
        <p className="text-cream/85 text-sm sm:text-base mt-2 max-w-xl">
          Reserve your seat in seconds with instant overlap checking and reference confirmation.
        </p>
      </div>

      {confirmedRef && (
        <div className="rounded-3xl bg-mango-soft border-2 border-mango-deep p-5 flex items-center gap-4">
          <CheckCircle2 className="w-8 h-8 text-leaf shrink-0" />
          <div>
            <p className="font-display font-extrabold text-lg text-charcoal">
              Reservation Confirmed! Ref: {confirmedRef}
            </p>
            <p className="text-xs text-charcoal/80">
              Your table is reserved for {guests} guests on {date} at {timeSlot} ({zone}).
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form */}
        <form onSubmit={handleBook} className="lg:col-span-7 rounded-3xl bg-white border border-line p-6 shadow-sm space-y-5">
          <h2 className="font-display font-bold text-2xl text-charcoal">Reservation Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your Name" className="h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-medium focus:outline-none focus:border-leaf" />
            <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+91 Phone" className="h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-medium focus:outline-none focus:border-leaf" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-warm inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> Date</span>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-medium" />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-warm inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Guests</span>
              <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-bold">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => <option key={g} value={g}>{g} {g === 1 ? "Guest" : "Guests"}</option>)}
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-warm inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Preferred Time</span>
            <div className="flex flex-wrap gap-2">
              {TIME_SLOTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeSlot(t)}
                  className={cn(
                    "rounded-full px-4 py-2 text-xs font-bold border transition cursor-pointer",
                    timeSlot === t ? "bg-charcoal text-mango border-charcoal" : "bg-sand/70 text-charcoal border-line hover:border-charcoal/40"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-warm">Seating Zone</span>
            <div className="grid grid-cols-2 gap-2.5">
              {ZONES.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZone(z)}
                  className={cn(
                    "rounded-2xl border-2 p-3 text-left text-xs font-bold transition cursor-pointer",
                    zone === z ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-line bg-cream/50 text-charcoal"
                  )}
                >
                  {z}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={occasion} onChange={(e) => setOccasion(e.target.value)} placeholder="Occasion (Birthday, Anniversary...)" className="h-11 rounded-2xl bg-cream border border-line px-4 text-sm" />
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special request (high chair, corner...)" className="h-11 rounded-2xl bg-cream border border-line px-4 text-sm" />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-13 rounded-full bg-chilli hover:bg-chilli-dark text-white font-extrabold text-sm shadow-tactile transition cursor-pointer"
          >
            {submitting ? "Checking Table Availability..." : "Confirm Table Reservation"}
          </button>
        </form>

        {/* Live Reservations History */}
        <aside className="lg:col-span-5 space-y-4">
          <h2 className="font-display font-bold text-2xl text-charcoal">Upcoming Bookings</h2>
          {reservations.map((r) => (
            <div key={r.id} className="rounded-3xl bg-white border border-line p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-extrabold text-sm text-charcoal">{r.referenceCode}</span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase",
                    r.status === "confirmed" ? "bg-leaf-soft text-leaf-dark" : r.status === "cancelled" ? "bg-sand-deep text-slate-warm" : "bg-mango-soft text-[#7A5500]"
                  )}
                >
                  {r.status}
                </span>
              </div>
              <p className="text-sm font-bold text-charcoal">
                {r.customerName} • {r.guests} guests • Table {r.tableLabel ?? "TBD"}
              </p>
              <p className="text-xs text-slate-warm">
                {r.date} at {r.timeSlot} • {r.seatingPreference}
              </p>
              {r.status !== "cancelled" && (
                <button
                  onClick={() => handleCancel(r.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-chilli hover:underline cursor-pointer pt-1"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel Booking
                </button>
              )}
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
