import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addAuditLog,
  addNotification,
  commitDb,
  getDb,
  transitionOrderStatus,
} from "@/lib/server/db";
import { generateId } from "@/lib/utils";
import type { OrderStatus, UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  action: z.enum([
    "set_status",
    "assign_partner",
    "verify_otp",
    "confirm_cash",
    "report_issue",
    "cancel",
    "refund",
    "review",
  ]),
  status: z.string().optional(),
  note: z.string().max(260).optional(),
  partnerId: z.string().optional(),
  otp: z.string().optional(),
  issueType: z.string().optional(),
  reason: z.string().max(200).optional(),
  actorRole: z
    .enum(["customer", "delivery_partner", "staff", "manager", "super_admin"])
    .optional(),
  actorName: z.string().max(80).optional(),
  rating: z.number().min(1).max(5).optional(),
  comment: z.string().max(400).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  const order = db.orders.find((o) => o.id === id || o.orderNumber === id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  const order = db.orders.find((o) => o.id === id || o.orderNumber === id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { action } = parsed.data;
  const actorRole: UserRole = parsed.data.actorRole ?? "manager";
  const actorName = parsed.data.actorName ?? "ZESTO Staff";

  if (action === "set_status" && parsed.data.status) {
    const updated = transitionOrderStatus(
      order.id,
      parsed.data.status as OrderStatus,
      parsed.data.note || `Order moved to ${parsed.data.status.replace(/_/g, " ")}.`,
      actorRole,
      actorName
    );
    return NextResponse.json({ order: updated });
  }

  if (action === "assign_partner" && parsed.data.partnerId) {
    const partner = db.deliveryPartners.find((p) => p.id === parsed.data.partnerId);
    if (!partner) {
      return NextResponse.json({ error: "Delivery partner not found." }, { status: 404 });
    }
    order.deliveryPartnerId = partner.id;
    order.deliveryPartnerName = partner.name;
    order.deliveryPartnerPhone = partner.phone;
    partner.isAvailable = false;
    partner.sharingLocation = true;
    addNotification(
      "delivery",
      `New Assignment #${order.orderNumber}`,
      `Pickup at ZESTO kitchen → ${order.deliveryAddress?.area ?? "Customer"} (${order.paymentMethod.toUpperCase()})`,
      order.id
    );
    const updated = transitionOrderStatus(
      order.id,
      "partner_assigned",
      `Assigned to delivery partner ${partner.name}.`,
      actorRole,
      actorName
    );
    return NextResponse.json({ order: updated });
  }

  if (action === "verify_otp") {
    const supplied = (parsed.data.otp ?? "").trim();
    if (supplied !== order.deliveryOtp) {
      return NextResponse.json(
        { error: "Incorrect OTP. Please confirm the 4-digit code shown on the customer's tracking screen." },
        { status: 400 }
      );
    }
    if (order.paymentMethod === "cod") {
      order.cashCollected = true;
      order.paymentStatus = "paid";
    }
    const partner = db.deliveryPartners.find((p) => p.id === order.deliveryPartnerId);
    if (partner) {
      partner.isAvailable = true;
      partner.sharingLocation = false;
      partner.completedDeliveries += 1;
      partner.todayEarningsPaise += 4500;
      if (order.paymentMethod === "cod") {
        partner.pendingCashPaise += order.totalPaise;
      }
    }
    const updated = transitionOrderStatus(
      order.id,
      "delivered",
      "Delivery OTP verified and handed over safely. Enjoy your meal!",
      "delivery_partner",
      partner?.name ?? actorName
    );
    return NextResponse.json({ order: updated });
  }

  if (action === "confirm_cash") {
    order.cashCollected = true;
    order.paymentStatus = "paid";
    order.updatedAt = new Date().toISOString();
    addAuditLog(actorName, "delivery_partner", "COD_COLLECTED", `Cash collected for ${order.orderNumber}`);
    commitDb("order_updated", { orderId: order.id });
    return NextResponse.json({ order });
  }

  if (action === "report_issue") {
    order.issueReport = {
      type: parsed.data.issueType || "Delivery Delay",
      notes: parsed.data.note || "Reported by partner.",
      reportedAt: new Date().toISOString(),
      partnerName: actorName,
    };
    addNotification(
      "admin",
      `Issue on #${order.orderNumber}`,
      `${order.issueReport.type}: ${order.issueReport.notes}`,
      order.id
    );
    const updated = transitionOrderStatus(
      order.id,
      "delayed",
      `Delivery update: ${order.issueReport.type} — support team notified.`,
      "delivery_partner",
      actorName
    );
    return NextResponse.json({ order: updated });
  }

  if (action === "cancel") {
    order.cancellationReason = parsed.data.reason || "Cancelled by request.";
    const updated = transitionOrderStatus(
      order.id,
      parsed.data.status === "rejected" ? "rejected" : "cancelled",
      order.cancellationReason,
      actorRole,
      actorName
    );
    return NextResponse.json({ order: updated });
  }

  if (action === "refund") {
    const next = parsed.data.status === "refund_completed" ? "refund_completed" : "refund_initiated";
    const updated = transitionOrderStatus(
      order.id,
      next,
      next === "refund_completed"
        ? "Sandbox refund completed to original payment method."
        : "Refund initiated and awaiting bank confirmation.",
      actorRole,
      actorName
    );
    return NextResponse.json({ order: updated });
  }

  if (action === "review") {
    if (order.status !== "delivered") {
      return NextResponse.json(
        { error: "Reviews can only be submitted for delivered orders." },
        { status: 400 }
      );
    }
    const rating = parsed.data.rating ?? 5;
    const comment = (parsed.data.comment ?? "").trim() || "Delicious food and speedy delivery!";
    order.reviewed = true;
    db.reviews.unshift({
      id: generateId("rev"),
      orderId: order.id,
      foodItemId: order.items[0]?.foodItemId,
      foodName: order.items[0]?.foodName,
      authorName: order.customerName,
      rating,
      comment,
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    });
    commitDb("review_added", { orderId: order.id });
    return NextResponse.json({ order });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
