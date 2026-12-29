import fs from "node:fs";
import path from "node:path";
import { EventEmitter } from "node:events";
import { createInitialSeedState } from "@/lib/seed-data";
import { generateId } from "@/lib/utils";
import type {
  Coupon,
  DatabaseState,
  DeliveryAddress,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  UserRole,
} from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "zesto-db.json");

interface GlobalStore {
  state?: DatabaseState;
  emitter?: EventEmitter;
}

const g = globalThis as unknown as { __zestoStore?: GlobalStore };
if (!g.__zestoStore) {
  g.__zestoStore = {};
}

export function getRealtimeEmitter(): EventEmitter {
  if (!g.__zestoStore!.emitter) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(100);
    g.__zestoStore!.emitter = emitter;
  }
  return g.__zestoStore!.emitter;
}

function loadFromDisk(): DatabaseState | null {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && parsed.menu && parsed.restaurant) {
        return parsed;
      }
    }
  } catch (err) {
    console.error("[zesto-db] Failed to read db file, re-seeding:", err);
  }
  return null;
}

function saveToDisk(state: DatabaseState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error("[zesto-db] Failed to persist db file:", err);
  }
}

export function getDb(): DatabaseState {
  if (!g.__zestoStore!.state) {
    const disk = loadFromDisk();
    if (disk) {
      g.__zestoStore!.state = disk;
    } else {
      const seed = createInitialSeedState();
      g.__zestoStore!.state = seed;
      saveToDisk(seed);
    }
  }
  return g.__zestoStore!.state!;
}

export function commitDb(eventType: string, payload?: Record<string, unknown>): DatabaseState {
  const db = getDb();
  db.updatedAt = new Date().toISOString();
  saveToDisk(db);
  getRealtimeEmitter().emit("update", {
    type: eventType,
    timestamp: db.updatedAt,
    payload: payload ?? {},
  });
  return db;
}

export function resetDb(): DatabaseState {
  const seed = createInitialSeedState();
  g.__zestoStore!.state = seed;
  saveToDisk(seed);
  getRealtimeEmitter().emit("update", {
    type: "reset",
    timestamp: seed.updatedAt,
    payload: {},
  });
  return seed;
}

export function addNotification(
  audience: "customer" | "admin" | "delivery",
  title: string,
  body: string,
  orderId?: string
) {
  const db = getDb();
  db.notifications.unshift({
    id: generateId("notif"),
    audience,
    title,
    body,
    orderId,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 60) {
    db.notifications = db.notifications.slice(0, 60);
  }
}

export function addAuditLog(actorName: string, actorRole: UserRole, action: string, details: string) {
  const db = getDb();
  db.auditLogs.unshift({
    id: generateId("log"),
    actorName,
    actorRole,
    action,
    details,
    timestamp: new Date().toISOString(),
  });
  if (db.auditLogs.length > 100) {
    db.auditLogs = db.auditLogs.slice(0, 100);
  }
}

export function computeCouponDiscount(
  coupon: Coupon | undefined,
  subtotalPaise: number
): { discountPaise: number; error?: string } {
  if (!coupon) return { discountPaise: 0 };
  if (!coupon.isActive) return { discountPaise: 0, error: "This coupon is currently inactive." };
  if (subtotalPaise < coupon.minOrderPaise) {
    return {
      discountPaise: 0,
      error: `Minimum order of ₹${Math.round(coupon.minOrderPaise / 100)} required for ${coupon.code}.`,
    };
  }
  if (coupon.discountType === "flat") {
    return { discountPaise: Math.min(coupon.discountValue, subtotalPaise) };
  }
  const pct = Math.round((subtotalPaise * coupon.discountValue) / 100);
  const capped = coupon.maxDiscountPaise ? Math.min(pct, coupon.maxDiscountPaise) : pct;
  return { discountPaise: Math.min(capped, subtotalPaise) };
}

export interface CreateOrderInput {
  orderType: OrderType;
  slotId?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: DeliveryAddress;
  instructions?: string;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  idempotencyKey?: string;
  items: {
    foodItemId: string;
    variantId?: string;
    addonIds?: string[];
    specialNote?: string;
    quantity: number;
  }[];
}

export function calculateKitchenWorkload(db: DatabaseState) {
  const activeOrders = db.orders.filter((o) =>
    ["placed", "confirmed", "preparing"].includes(o.status)
  ).length;
  const ratio = Math.min(1, activeOrders / Math.max(1, db.restaurant.kitchenCapacity));
  const extraMins = Math.round(ratio * 18);
  const workloadLabel =
    ratio >= 0.75 ? "High Load" : ratio >= 0.4 ? "Moderate Load" : "Smooth Flow";
  return {
    activeOrders,
    workloadLabel,
    estPrepMins: db.restaurant.avgPrepMins + extraMins,
    estDeliveryMins: db.restaurant.avgDeliveryMins + extraMins,
  };
}

export function createAuthoritativeOrder(
  input: CreateOrderInput
): { order?: Order; error?: string; status?: number } {
  const db = getDb();

  // Idempotency protection against double submission
  if (input.idempotencyKey) {
    const existing = db.orders.find((o) => o.idempotencyKey === input.idempotencyKey);
    if (existing) {
      return { order: existing };
    }
  }

  const mode = db.restaurant.statusOverride;
  const isScheduled =
    input.orderType === "scheduled_delivery" || input.orderType === "scheduled_pickup";
  const isDelivery =
    input.orderType === "delivery" || input.orderType === "scheduled_delivery";

  if (db.restaurant.ordersPaused && !isScheduled) {
    return { error: "Incoming immediate orders are temporarily paused by the kitchen.", status: 409 };
  }
  if ((mode === "closed" || mode === "temporarily_closed" || mode === "opening_soon") && !isScheduled) {
    return { error: `Kitchen is currently ${mode.replace("_", " ")}. Please choose a scheduled slot.`, status: 409 };
  }
  if (mode === "scheduled_only" && !isScheduled) {
    return { error: "We are accepting scheduled pre-orders only right now.", status: 409 };
  }
  if (isDelivery && (!db.restaurant.deliveryEnabled || mode === "pickup_only" || mode === "delivery_unavailable")) {
    return { error: "Home delivery is currently paused. Please switch to restaurant pickup.", status: 409 };
  }

  // Revalidate menu items, stock, and authoritative prices on the server
  const orderItems: OrderItem[] = [];
  let subtotalPaise = 0;

  for (const reqItem of input.items) {
    const dish = db.menu.find((m) => m.id === reqItem.foodItemId && m.isActive);
    if (!dish) {
      return { error: "One of the items in your cart is no longer available.", status: 400 };
    }
    if (!dish.inStock) {
      return { error: `${dish.name} just went out of stock. Please remove it to continue.`, status: 409 };
    }
    const variant =
      dish.variants.find((v) => v.id === reqItem.variantId) ??
      dish.variants.find((v) => v.isDefault) ??
      dish.variants[0];
    const selectedAddons = dish.addons.filter((a) => reqItem.addonIds?.includes(a.id));
    const basePrice = dish.discountPricePaise ?? dish.pricePaise;
    const unitPricePaise =
      basePrice +
      (variant?.priceDeltaPaise ?? 0) +
      selectedAddons.reduce((sum, a) => sum + a.pricePaise, 0);
    const qty = Math.max(1, Math.min(25, Math.floor(reqItem.quantity)));
    const lineTotalPaise = unitPricePaise * qty;
    subtotalPaise += lineTotalPaise;

    orderItems.push({
      id: generateId("oi"),
      foodItemId: dish.id,
      foodName: dish.name,
      foodImage: dish.imageUrl,
      isVeg: dish.isVeg,
      variantName: variant?.name,
      addons: selectedAddons.map((a) => ({ id: a.id, name: a.name, pricePaise: a.pricePaise })),
      specialNote: reqItem.specialNote?.trim() || undefined,
      unitPricePaise,
      quantity: qty,
      lineTotalPaise,
    });
  }

  if (orderItems.length === 0) {
    return { error: "Your cart is empty.", status: 400 };
  }

  if (subtotalPaise < db.restaurant.minOrderPaise) {
    return {
      error: `Minimum order value is ₹${Math.round(db.restaurant.minOrderPaise / 100)}.`,
      status: 400,
    };
  }

  // Atomic slot capacity verification & increment
  let slotLabel = isDelivery ? "Immediate Delivery" : "Restaurant Pickup";
  if (isScheduled) {
    const slot = db.slots.find((s) => s.id === input.slotId);
    if (!slot || slot.isBlocked) {
      return { error: "Selected time slot is no longer available.", status: 409 };
    }
    if (isDelivery) {
      if (slot.bookedDeliveryOrders >= slot.maxDeliveryOrders) {
        return { error: `Slot ${slot.label} is fully booked for delivery.`, status: 409 };
      }
      slot.bookedDeliveryOrders += 1;
    } else {
      if (slot.bookedPickupOrders >= slot.maxPickupOrders) {
        return { error: `Slot ${slot.label} is fully booked for pickup.`, status: 409 };
      }
      slot.bookedPickupOrders += 1;
    }
    slotLabel = `${slot.dateLabel} • ${slot.label}`;
  }

  // Server-side coupon calculation
  let discountPaise = 0;
  let appliedCoupon: string | undefined;
  if (input.couponCode?.trim()) {
    const found = db.coupons.find(
      (c) => c.code.toUpperCase() === input.couponCode!.trim().toUpperCase()
    );
    const result = computeCouponDiscount(found, subtotalPaise);
    if (result.error) {
      return { error: result.error, status: 400 };
    }
    discountPaise = result.discountPaise;
    appliedCoupon = found?.code;
  }

  const packagingFeePaise = db.restaurant.packagingFeePaise;
  const deliveryFeePaise = isDelivery
    ? subtotalPaise >= db.restaurant.freeDeliveryAbovePaise
      ? 0
      : db.restaurant.deliveryFeePaise
    : 0;
  const taxableBase = Math.max(0, subtotalPaise - discountPaise);
  const taxPaise = Math.round((taxableBase * db.restaurant.gstRatePercent) / 100);
  const totalPaise = taxableBase + packagingFeePaise + deliveryFeePaise + taxPaise;

  const workload = calculateKitchenWorkload(db);
  const now = new Date().toISOString();
  const orderNumber = `ZST-${1044 + db.orders.length}`;
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  const isPaidOnline = input.paymentMethod === "razorpay" || input.paymentMethod === "upi";

  const order: Order = {
    id: generateId("ord"),
    orderNumber,
    orderType: input.orderType,
    status: "placed",
    slotId: input.slotId,
    slotLabel,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    deliveryAddress: isDelivery ? input.deliveryAddress : undefined,
    instructions: input.instructions?.trim() || undefined,
    items: orderItems,
    subtotalPaise,
    discountPaise,
    couponCode: appliedCoupon,
    packagingFeePaise,
    deliveryFeePaise,
    taxPaise,
    totalPaise,
    paymentMethod: input.paymentMethod,
    paymentStatus: isPaidOnline ? "paid" : "pending",
    paymentRef: isPaidOnline
      ? `${input.paymentMethod === "razorpay" ? "rzp_sandbox" : "upi_sandbox"}_${Date.now().toString(36)}`
      : undefined,
    deliveryOtp: otp,
    etaMinutes: isDelivery ? workload.estDeliveryMins : workload.estPrepMins,
    cashCollected: false,
    idempotencyKey: input.idempotencyKey,
    createdAt: now,
    updatedAt: now,
    history: [
      {
        status: "placed",
        note: isPaidOnline
          ? `Order placed & verified via ${input.paymentMethod.toUpperCase()} (sandbox mode).`
          : "Order placed with Cash on Delivery.",
        actorRole: "customer",
        timestamp: now,
      },
    ],
  };

  db.orders.unshift(order);
  addNotification(
    "admin",
    `New Order #${order.orderNumber}`,
    `${order.customerName} • ₹${Math.round(order.totalPaise / 100)} (${order.paymentMethod.toUpperCase()})`,
    order.id
  );
  addNotification(
    "customer",
    `Order #${order.orderNumber} Placed!`,
    `Sent to ZESTO kitchen. Estimated ready time: ${order.etaMinutes} mins.`,
    order.id
  );
  addAuditLog(order.customerName, "customer", "ORDER_CREATED", `Created ${order.orderNumber} (${order.orderType}) totaling ₹${Math.round(order.totalPaise / 100)}`);
  commitDb("order_created", { orderId: order.id, orderNumber: order.orderNumber });

  return { order };
}

export function transitionOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  note: string,
  actorRole: UserRole,
  actorName: string
): Order | null {
  const db = getDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return null;

  order.status = nextStatus;
  order.updatedAt = new Date().toISOString();
  if (nextStatus === "delivered") {
    order.etaMinutes = 0;
  } else if (nextStatus === "preparing") {
    order.etaMinutes = Math.max(12, order.etaMinutes - 4);
  } else if (nextStatus === "out_for_delivery") {
    order.etaMinutes = 12;
  } else if (nextStatus === "arriving_soon") {
    order.etaMinutes = 4;
  }

  order.history.push({
    status: nextStatus,
    note,
    actorRole,
    timestamp: order.updatedAt,
  });

  if (nextStatus === "refund_completed") {
    order.paymentStatus = "refunded";
  } else if (nextStatus === "refund_initiated") {
    order.paymentStatus = "refund_initiated";
  }

  addNotification("customer", `Order #${order.orderNumber} Update`, note, order.id);
  addAuditLog(actorName, actorRole, "ORDER_STATUS", `${order.orderNumber} → ${nextStatus}: ${note}`);
  commitDb("order_updated", { orderId: order.id, status: nextStatus });
  return order;
}
