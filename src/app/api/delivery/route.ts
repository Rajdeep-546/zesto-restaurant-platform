import { NextRequest, NextResponse } from "next/server";
import { addAuditLog, commitDb, getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const partner = db.deliveryPartners.find((p) => p.id === body.partnerId);
  if (!partner) {
    return NextResponse.json({ error: "Partner not found." }, { status: 404 });
  }

  if (typeof body.isOnline === "boolean") {
    partner.isOnline = body.isOnline;
    if (!body.isOnline) {
      partner.isAvailable = false;
      partner.sharingLocation = false;
    } else {
      partner.isAvailable = true;
    }
  }
  if (typeof body.sharingLocation === "boolean") {
    partner.sharingLocation = body.sharingLocation;
  }
  if (typeof body.lat === "number" && typeof body.lng === "number") {
    partner.lastLat = body.lat;
    partner.lastLng = body.lng;
    partner.lastLocationAt = new Date().toISOString();
  }
  if (body.settleCash === true) {
    partner.pendingCashPaise = 0;
  }

  addAuditLog(partner.name, "delivery_partner", "PARTNER_UPDATED", `Online: ${partner.isOnline}, Sharing GPS: ${partner.sharingLocation}`);
  commitDb("partner_updated", { partnerId: partner.id });
  return NextResponse.json({ partner });
}
