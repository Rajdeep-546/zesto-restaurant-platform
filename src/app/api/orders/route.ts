import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAuthoritativeOrder, getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  orderType: z.enum(["delivery", "pickup", "scheduled_delivery", "scheduled_pickup"]),
  slotId: z.string().optional(),
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(8).max(20),
  deliveryAddress: z
    .object({
      label: z.string().min(1),
      recipientName: z.string().min(1),
      phone: z.string().min(8),
      houseNo: z.string().min(1),
      street: z.string().min(2),
      landmark: z.string().optional(),
      area: z.string().min(2),
      pincode: z.string().min(4).max(10),
    })
    .optional(),
  instructions: z.string().max(300).optional(),
  couponCode: z.string().max(30).optional(),
  paymentMethod: z.enum(["cod", "upi", "razorpay"]),
  idempotencyKey: z.string().max(100).optional(),
  items: z
    .array(
      z.object({
        foodItemId: z.string().min(1),
        variantId: z.string().optional(),
        addonIds: z.array(z.string()).optional(),
        specialNote: z.string().max(200).optional(),
        quantity: z.number().int().min(1).max(25),
      })
    )
    .min(1),
});

export async function GET() {
  const db = getDb();
  return NextResponse.json({ orders: db.orders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your order details.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const isDelivery =
      parsed.data.orderType === "delivery" || parsed.data.orderType === "scheduled_delivery";
    if (isDelivery && !parsed.data.deliveryAddress) {
      return NextResponse.json(
        { error: "Delivery address is required for home delivery." },
        { status: 400 }
      );
    }

    const result = createAuthoritativeOrder(parsed.data);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status ?? 400 });
    }

    return NextResponse.json({ order: result.order }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Could not process order." }, { status: 500 });
  }
}
