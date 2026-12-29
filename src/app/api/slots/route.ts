import { NextRequest, NextResponse } from "next/server";
import { addAuditLog, commitDb, getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const slot = db.slots.find((s) => s.id === body.id);
  if (!slot) {
    return NextResponse.json({ error: "Slot not found." }, { status: 404 });
  }
  if (typeof body.isBlocked === "boolean") slot.isBlocked = body.isBlocked;
  if (typeof body.maxDeliveryOrders === "number") {
    slot.maxDeliveryOrders = Math.max(0, body.maxDeliveryOrders);
  }
  if (typeof body.maxPickupOrders === "number") {
    slot.maxPickupOrders = Math.max(0, body.maxPickupOrders);
  }
  addAuditLog("Restaurant Admin", "manager", "SLOT_UPDATED", `Updated slot ${slot.label} (blocked: ${slot.isBlocked})`);
  commitDb("slot_updated", { slotId: slot.id });
  return NextResponse.json({ slot });
}
