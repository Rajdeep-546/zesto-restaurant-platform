import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addAuditLog, addNotification, commitDb, getDb } from "@/lib/server/db";
import { generateId } from "@/lib/utils";
import type { ReservationStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(8).max(20),
  date: z.string().min(8),
  timeSlot: z.string().min(3),
  guests: z.number().int().min(1).max(16),
  seatingPreference: z.enum(["Indoor AC", "Courtyard Garden", "Window Booth", "Family Lounge"]),
  occasion: z.string().max(60).optional(),
  notes: z.string().max(240).optional(),
});

export async function GET() {
  const db = getDb();
  return NextResponse.json({ reservations: db.reservations, tables: db.tables });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all reservation fields." }, { status: 400 });
  }

  const d = parsed.data;
  const bookedTableIds = new Set(
    db.reservations
      .filter(
        (r) =>
          r.date === d.date &&
          r.timeSlot === d.timeSlot &&
          r.status !== "cancelled" &&
          r.status !== "completed"
      )
      .map((r) => r.tableId)
  );

  // Pick best matching free table by zone and seat capacity
  const candidates = db.tables
    .filter((t) => t.isActive && !bookedTableIds.has(t.id) && t.seats >= d.guests)
    .sort((a, b) => {
      const aZone = a.zone === d.seatingPreference ? 0 : 1;
      const bZone = b.zone === d.seatingPreference ? 0 : 1;
      return aZone - bZone || a.seats - b.seats;
    });

  if (candidates.length === 0) {
    return NextResponse.json(
      { error: "No tables available for that party size and slot. Try another time!" },
      { status: 409 }
    );
  }

  const assigned = candidates[0];
  const refCode = `ZST-TB-${Math.floor(1000 + Math.random() * 9000)}`;
  const reservation = {
    id: generateId("res"),
    referenceCode: refCode,
    tableId: assigned.id,
    tableLabel: assigned.label,
    customerName: d.customerName.trim(),
    customerPhone: d.customerPhone.trim(),
    date: d.date,
    timeSlot: d.timeSlot,
    guests: d.guests,
    seatingPreference: d.seatingPreference,
    occasion: d.occasion?.trim() || undefined,
    notes: d.notes?.trim() || undefined,
    status: "confirmed" as ReservationStatus,
    createdAt: new Date().toISOString(),
  };

  db.reservations.unshift(reservation);
  addNotification(
    "admin",
    `Table Reserved ${refCode}`,
    `${reservation.customerName} • ${reservation.guests} guests on ${reservation.date} at ${reservation.timeSlot} (${assigned.label}).`
  );
  addAuditLog(reservation.customerName, "customer", "TABLE_BOOKED", `${refCode} assigned ${assigned.label}`);
  commitDb("reservation_created", { reservationId: reservation.id });
  return NextResponse.json({ reservation }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const res = db.reservations.find((r) => r.id === body.id);
  if (!res) {
    return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
  }
  if (body.status) {
    res.status = body.status as ReservationStatus;
  }
  if (body.timeSlot) {
    res.timeSlot = body.timeSlot;
  }
  addAuditLog("Restaurant Admin", "manager", "RESERVATION_UPDATED", `${res.referenceCode} → ${res.status}`);
  commitDb("reservation_updated", { reservationId: res.id });
  return NextResponse.json({ reservation: res });
}
