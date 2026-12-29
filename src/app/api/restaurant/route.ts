import { NextRequest, NextResponse } from "next/server";
import { addAuditLog, commitDb, getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const patch = await req.json();

  const allowedKeys = [
    "brandName",
    "tagline",
    "phone",
    "email",
    "address",
    "city",
    "areaLabel",
    "pincode",
    "serviceRadiusKm",
    "minOrderPaise",
    "deliveryFeePaise",
    "freeDeliveryAbovePaise",
    "packagingFeePaise",
    "gstRatePercent",
    "avgPrepMins",
    "avgDeliveryMins",
    "kitchenCapacity",
    "deliveryEnabled",
    "pickupEnabled",
    "scheduledOrdersEnabled",
    "tableBookingEnabled",
    "ordersPaused",
    "statusOverride",
    "statusNote",
    "openTime",
    "closeTime",
    "nextOpeningLabel",
    "primaryColor",
    "secondaryColor",
    "accentColor",
  ] as const;

  const rest = db.restaurant as unknown as Record<string, unknown>;
  for (const key of allowedKeys) {
    if (key in patch && patch[key] !== undefined) {
      rest[key] = patch[key];
    }
  }

  addAuditLog(
    "Restaurant Admin",
    "super_admin",
    "SETTINGS_UPDATED",
    `Updated restaurant settings (mode: ${db.restaurant.statusOverride}, paused: ${db.restaurant.ordersPaused}).`
  );
  commitDb("restaurant_updated", { statusOverride: db.restaurant.statusOverride });
  return NextResponse.json({ restaurant: db.restaurant });
}
