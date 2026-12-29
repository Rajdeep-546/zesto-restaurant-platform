import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { OrderStatus, RestaurantMode } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatISTTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

export function formatISTDateTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; colorClass: string; badgeBg: string; stepIndex: number }
> = {
  placed: { label: "Order Placed", shortLabel: "New", colorClass: "text-chilli-dark", badgeBg: "bg-chilli-soft text-chilli-dark", stepIndex: 0 },
  confirmed: { label: "Order Confirmed", shortLabel: "Accepted", colorClass: "text-tangerine", badgeBg: "bg-tangerine-soft text-[#B44A0E]", stepIndex: 1 },
  preparing: { label: "Preparing Your Food", shortLabel: "Preparing", colorClass: "text-[#9A6B00]", badgeBg: "bg-mango-soft text-[#7A5500]", stepIndex: 2 },
  ready_for_pickup: { label: "Ready for Pickup", shortLabel: "Ready", colorClass: "text-leaf-dark", badgeBg: "bg-leaf-soft text-leaf-dark", stepIndex: 3 },
  partner_assigned: { label: "Delivery Partner Assigned", shortLabel: "Assigned", colorClass: "text-leaf-dark", badgeBg: "bg-leaf-soft text-leaf-dark", stepIndex: 4 },
  picked_up: { label: "Order Picked Up", shortLabel: "Picked Up", colorClass: "text-leaf-dark", badgeBg: "bg-leaf-soft text-leaf-dark", stepIndex: 5 },
  out_for_delivery: { label: "Out for Delivery", shortLabel: "On the Way", colorClass: "text-chilli-dark", badgeBg: "bg-chilli-soft text-chilli-dark", stepIndex: 6 },
  arriving_soon: { label: "Arriving Soon", shortLabel: "Arriving", colorClass: "text-leaf-dark", badgeBg: "bg-leaf-soft text-leaf-dark", stepIndex: 7 },
  delivered: { label: "Delivered", shortLabel: "Completed", colorClass: "text-leaf-dark", badgeBg: "bg-leaf text-white", stepIndex: 8 },
  rejected: { label: "Order Rejected", shortLabel: "Rejected", colorClass: "text-chilli-dark", badgeBg: "bg-chilli text-white", stepIndex: -1 },
  cancelled: { label: "Order Cancelled", shortLabel: "Cancelled", colorClass: "text-slate-warm", badgeBg: "bg-sand-deep text-charcoal", stepIndex: -1 },
  delayed: { label: "Delivery Delayed", shortLabel: "Delayed", colorClass: "text-[#B44A0E]", badgeBg: "bg-tangerine-soft text-[#B44A0E]", stepIndex: 6 },
  attempt_failed: { label: "Delivery Attempt Failed", shortLabel: "Issue", colorClass: "text-chilli-dark", badgeBg: "bg-chilli-soft text-chilli-dark", stepIndex: 6 },
  refund_initiated: { label: "Refund Initiated", shortLabel: "Refunding", colorClass: "text-[#9A6B00]", badgeBg: "bg-mango-soft text-[#7A5500]", stepIndex: -1 },
  refund_completed: { label: "Refund Completed", shortLabel: "Refunded", colorClass: "text-leaf-dark", badgeBg: "bg-leaf-soft text-leaf-dark", stepIndex: -1 },
};

export const RESTAURANT_MODE_META: Record<
  RestaurantMode,
  { label: string; badgeClass: string; dotClass: string; allowImmediate: boolean; allowDelivery: boolean }
> = {
  open: { label: "Open Now", badgeClass: "bg-leaf-soft text-leaf-dark border-leaf/25", dotClass: "bg-leaf", allowImmediate: true, allowDelivery: true },
  busy: { label: "Kitchen Busy", badgeClass: "bg-tangerine-soft text-[#A8440A] border-tangerine/30", dotClass: "bg-tangerine", allowImmediate: true, allowDelivery: true },
  opening_soon: { label: "Opening Soon", badgeClass: "bg-mango-soft text-[#7A5500] border-mango-deep/35", dotClass: "bg-mango-deep", allowImmediate: false, allowDelivery: false },
  closing_soon: { label: "Closing Soon", badgeClass: "bg-tangerine-soft text-[#A8440A] border-tangerine/30", dotClass: "bg-tangerine", allowImmediate: true, allowDelivery: true },
  closed: { label: "Closed", badgeClass: "bg-chilli-soft text-chilli-dark border-chilli/25", dotClass: "bg-chilli", allowImmediate: false, allowDelivery: false },
  temporarily_closed: { label: "Temporarily Closed", badgeClass: "bg-chilli-soft text-chilli-dark border-chilli/25", dotClass: "bg-chilli", allowImmediate: false, allowDelivery: false },
  delivery_unavailable: { label: "Pickup Only", badgeClass: "bg-mango-soft text-[#7A5500] border-mango-deep/35", dotClass: "bg-mango-deep", allowImmediate: true, allowDelivery: false },
  pickup_only: { label: "Pickup Only", badgeClass: "bg-mango-soft text-[#7A5500] border-mango-deep/35", dotClass: "bg-mango-deep", allowImmediate: true, allowDelivery: false },
  scheduled_only: { label: "Pre-Orders Only", badgeClass: "bg-sand text-charcoal border-line", dotClass: "bg-charcoal", allowImmediate: false, allowDelivery: true },
};

export const SPICE_LABELS = ["No Spice", "Mild", "Medium", "Fiery"];

export function safeSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
