"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  PackageCheck,
  Bike,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Printer,
  ArrowLeft,
  AlertTriangle,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn, formatINR, formatISTTime, ORDER_STATUS_META } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

const DELIVERY_STEPS: { status: OrderStatus; title: string; desc: string; icon: typeof Clock }[] = [
  { status: "placed", title: "Order Placed", desc: "Received at ZESTO kitchen", icon: Clock },
  { status: "confirmed", title: "Order Confirmed", desc: "Accepted by kitchen manager", icon: CheckCircle2 },
  { status: "preparing", title: "Preparing Your Food", desc: "Freshly cooked on order", icon: ChefHat },
  { status: "ready_for_pickup", title: "Ready for Pickup", desc: "Packed hot & sealed", icon: PackageCheck },
  { status: "partner_assigned", title: "Delivery Partner Assigned", desc: "Rider heading to kitchen", icon: Bike },
  { status: "picked_up", title: "Order Picked Up", desc: "Safely inside thermal bag", icon: PackageCheck },
  { status: "out_for_delivery", title: "Out for Delivery", desc: "Riding toward your area", icon: Bike },
  { status: "arriving_soon", title: "Arriving Soon", desc: "Keep your 4-digit OTP ready", icon: MapPin },
  { status: "delivered", title: "Delivered", desc: "Handed over safely. Enjoy!", icon: CheckCircle2 },
];

const PICKUP_STEPS: { status: OrderStatus; title: string; desc: string; icon: typeof Clock }[] = [
  { status: "placed", title: "Order Placed", desc: "Received at ZESTO counter", icon: Clock },
  { status: "confirmed", title: "Order Confirmed", desc: "Accepted by kitchen", icon: CheckCircle2 },
  { status: "preparing", title: "Preparing Your Food", desc: "Freshly cooked to order", icon: ChefHat },
  { status: "ready_for_pickup", title: "Ready for Pickup", desc: "Collect from front counter", icon: PackageCheck },
  { status: "delivered", title: "Picked Up", desc: "Collected by customer", icon: CheckCircle2 },
];

export default function TrackOrderPage() {
  const { id } = useParams<{ id: string }>();
  const { data, connected, refresh } = useZestoData();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const order = data?.orders.find((o) => o.id === id || o.orderNumber === id);
  const partner = order?.deliveryPartnerId
    ? data?.deliveryPartners.find((p) => p.id === order.deliveryPartnerId)
    : undefined;

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-sand animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-extrabold text-3xl text-charcoal">Order not found</h1>
        <p className="text-sm text-slate-warm">Double-check your tracking link or browse recent orders.</p>
        <Link href="/orders" className="inline-flex rounded-full bg-chilli text-white px-6 py-3 font-bold text-sm">
          View Orders
        </Link>
      </div>
    );
  }

  const isPickup = order.orderType === "pickup" || order.orderType === "scheduled_pickup";
  const steps = isPickup ? PICKUP_STEPS : DELIVERY_STEPS;
  const meta = ORDER_STATUS_META[order.status];
  const isTerminalProblem = ["rejected", "cancelled", "refund_initiated", "refund_completed"].includes(order.status);
  const activeStepIdx = isPickup
    ? order.status === "delivered"
      ? 4
      : Math.min(3, Math.max(0, meta.stepIndex))
    : Math.max(0, meta.stepIndex);

  const handleCancel = async () => {
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "cancel",
        reason: "Cancelled by customer before preparation.",
        actorRole: "customer",
        actorName: order.customerName,
      }),
    });
    if (res.ok) {
      toast.success("Order cancelled.");
      refresh();
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "review", rating, comment }),
    });
    setSubmittingReview(false);
    if (res.ok) {
      toast.success("Thank you for your verified review!");
      refresh();
    } else {
      toast.error("Could not submit review.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-28 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/orders" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-warm hover:text-chilli">
          <ArrowLeft className="w-4 h-4" /> All Orders
        </Link>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border",
              connected
                ? "bg-leaf-soft text-leaf-dark border-leaf/20"
                : "bg-tangerine-soft text-[#A8440A] border-tangerine/30"
            )}
          >
            <Radio className="w-3.5 h-3.5" />
            {connected ? "Live Sync ON" : "Reconnecting (polling)"}
          </span>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-line px-3.5 py-1.5 text-xs font-bold text-charcoal hover:bg-sand cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5" /> Invoice
          </button>
        </div>
      </div>

      {/* Hero Status Banner */}
      <div className="rounded-[2rem] bg-charcoal text-cream p-6 sm:p-8 shadow-warm-lg relative overflow-hidden">
        <div className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-chilli/30 blur-2xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold", meta.badgeBg)}>
              {meta.label}
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
              Order #{order.orderNumber}
            </h1>
            <p className="text-sm text-cream/75">
              {order.slotLabel} • {order.items.reduce((s, i) => s + i.quantity, 0)} items •{" "}
              <span className="text-mango font-bold">{formatINR(order.totalPaise)}</span>{" "}
              ({order.paymentMethod.toUpperCase()} • {order.paymentStatus.toUpperCase()})
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!isPickup && order.status !== "delivered" && !isTerminalProblem && (
              <div className="rounded-3xl bg-mango text-charcoal px-5 py-3 text-center shadow-warm">
                <p className="text-[10px] font-extrabold uppercase tracking-widest">Delivery OTP</p>
                <p className="font-display font-black text-3xl tracking-[0.18em] leading-none mt-1">
                  {order.deliveryOtp}
                </p>
              </div>
            )}
            {order.status !== "delivered" && !isTerminalProblem && (
              <div className="rounded-3xl bg-white/10 border border-white/15 px-5 py-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-cream/70">Est. ETA</p>
                <p className="font-display font-black text-3xl text-white leading-none mt-1">
                  {order.etaMinutes}<span className="text-sm font-bold ml-0.5">m</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {order.issueReport && (
        <div className="rounded-2xl bg-tangerine-soft border border-tangerine/35 p-4 flex items-start gap-3 text-sm text-[#943B08]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Delivery Update: {order.issueReport.type}</p>
            <p className="text-xs mt-0.5">{order.issueReport.notes}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Vertical Progress Timeline */}
        <section className="lg:col-span-7 rounded-3xl bg-white border border-line p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-extrabold text-xl text-charcoal">Live Progress</h2>
            <span className="text-xs font-semibold text-slate-warm">Auto-updates in real time</span>
          </div>

          <div className="relative space-y-5">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const completed = !isTerminalProblem && idx <= activeStepIdx;
              const isCurrent = !isTerminalProblem && idx === activeStepIdx;
              const histEvent = order.history.find((h) => h.status === step.status);

              return (
                <div key={step.status} className="relative flex items-start gap-4">
                  {/* Connector line */}
                  {idx < steps.length - 1 && (
                    <span
                      className={cn(
                        "absolute left-[19px] top-10 bottom-[-20px] w-0.5 transition-colors",
                        !isTerminalProblem && idx < activeStepIdx ? "bg-leaf" : "bg-line"
                      )}
                    />
                  )}
                  <motion.span
                    animate={isCurrent ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                    transition={{ repeat: isCurrent ? Infinity : 0, duration: 1.8 }}
                    className={cn(
                      "relative z-10 w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors",
                      completed
                        ? isCurrent
                          ? "bg-chilli text-white shadow-warm"
                          : "bg-leaf text-white"
                        : "bg-sand text-slate-warm"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </motion.span>
                  <div className="flex-1 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("font-display font-bold text-sm sm:text-base", completed ? "text-charcoal" : "text-slate-warm")}>
                        {step.title}
                      </p>
                      {histEvent && (
                        <span className="text-[11px] font-semibold text-slate-warm">
                          {formatISTTime(histEvent.timestamp)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-warm mt-0.5">
                      {histEvent ? histEvent.note : step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {order.status === "placed" && (
            <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
              <p className="text-xs text-slate-warm">Need to cancel before prep starts?</p>
              <button
                onClick={handleCancel}
                className="rounded-full border border-chilli/40 text-chilli px-4 py-1.5 text-xs font-bold hover:bg-chilli-soft cursor-pointer"
              >
                Cancel Order
              </button>
            </div>
          )}
        </section>

        {/* Right Details Column */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Delivery Partner Card */}
          {partner && !isPickup && (
            <div className="rounded-3xl bg-white border border-line p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={partner.avatarUrl}
                  alt={partner.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-line"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-leaf-dark">
                    Your Delivery Partner
                  </p>
                  <p className="font-display font-extrabold text-lg text-charcoal truncate">
                    {partner.name}
                  </p>
                  <p className="text-xs text-slate-warm">{partner.vehicleType} • {partner.vehicleNumber}</p>
                </div>
                <a
                  href={`tel:${partner.phone}`}
                  aria-label="Call delivery partner"
                  className="h-10 w-10 rounded-full bg-leaf text-white flex items-center justify-center shrink-0"
                >
                  <Phone className="w-4 h-4" />
                </a>
              </div>
              <div className="rounded-2xl bg-sand p-3 text-xs flex items-start gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-charcoal">
                    {partner.sharingLocation && order.status !== "delivered"
                      ? `Last shared near ${partner.currentZone}`
                      : "Location sharing paused (active only during delivery)"}
                  </p>
                  <p className="text-[11px] text-slate-warm mt-0.5">
                    Updated: {formatISTTime(partner.lastLocationAt)} • {partner.lastLat.toFixed(4)}, {partner.lastLng.toFixed(4)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Demo Helper Tip */}
          {order.status !== "delivered" && !isTerminalProblem && (
            <div className="rounded-3xl bg-mango-soft border border-mango-deep/30 p-4 space-y-2 print:hidden">
              <p className="text-xs font-extrabold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-chilli" /> Live Demo Tip
              </p>
              <p className="text-xs text-charcoal/80 leading-relaxed">
                Open the <strong>Admin Portal</strong> or <strong>Rider App</strong> in another tab and move this order forward—watch this tracker update automatically with zero refresh!
              </p>
              <div className="flex gap-2 pt-1">
                <Link href="/admin" className="rounded-full bg-charcoal text-mango px-3.5 py-1.5 text-[11px] font-bold">
                  Open Admin →
                </Link>
                <Link href="/delivery" className="rounded-full bg-leaf text-white px-3.5 py-1.5 text-[11px] font-bold">
                  Open Rider →
                </Link>
              </div>
            </div>
          )}

          {/* Ordered Items & Invoice */}
          <div className="rounded-3xl bg-white border border-line p-5 shadow-sm space-y-3">
            <h3 className="font-display font-bold text-lg text-charcoal">Ordered Items</h3>
            <div className="space-y-2.5 text-sm">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-charcoal">
                      {item.quantity}× {item.foodName}
                    </p>
                    {item.variantName && <p className="text-[11px] text-slate-warm">{item.variantName}</p>}
                  </div>
                  <span className="font-bold text-charcoal">{formatINR(item.lineTotalPaise)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-line space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-warm"><span>Subtotal</span><span>{formatINR(order.subtotalPaise)}</span></div>
              {order.discountPaise > 0 && <div className="flex justify-between text-leaf-dark font-bold"><span>Discount</span><span>−{formatINR(order.discountPaise)}</span></div>}
              <div className="flex justify-between text-slate-warm"><span>Packaging</span><span>{formatINR(order.packagingFeePaise)}</span></div>
              <div className="flex justify-between text-slate-warm"><span>Delivery</span><span>{order.deliveryFeePaise === 0 ? "FREE" : formatINR(order.deliveryFeePaise)}</span></div>
              <div className="flex justify-between text-slate-warm"><span>GST</span><span>{formatINR(order.taxPaise)}</span></div>
              <div className="pt-2 border-t border-line flex justify-between font-display font-extrabold text-base text-charcoal">
                <span>Total Paid</span><span>{formatINR(order.totalPaise)}</span>
              </div>
            </div>
          </div>

          {/* Review Form (Only after Delivered) */}
          {order.status === "delivered" && !order.reviewed && (
            <form onSubmit={handleReviewSubmit} className="rounded-3xl bg-white border border-line p-5 shadow-sm space-y-3 print:hidden">
              <h3 className="font-display font-bold text-lg text-charcoal">Rate Your Meal</h3>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Rate ${n} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star className={cn("w-7 h-7 transition", n <= rating ? "fill-mango text-mango" : "text-line")} />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the food and delivery experience?"
                className="w-full rounded-2xl bg-cream border border-line px-3.5 py-2.5 text-sm focus:outline-none focus:border-chilli"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full h-11 rounded-full bg-leaf text-white font-extrabold text-sm cursor-pointer"
              >
                {submittingReview ? "Submitting..." : "Submit Verified Review"}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
