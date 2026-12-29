"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  Bike,
  Store,
  Clock,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  MapPin,
  ArrowLeft,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { cartEntryUnitPrice, useCartStore } from "@/lib/store/cart-store";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn, formatINR, RESTAURANT_MODE_META } from "@/lib/utils";
import type { OrderType, PaymentMethod } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { data } = useZestoData();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const couponCode = useCartStore((s) => s.couponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const orderType = useCartStore((s) => s.orderType);
  const setOrderType = useCartStore((s) => s.setOrderType);
  const selectedSlotId = useCartStore((s) => s.selectedSlotId);
  const setSelectedSlotId = useCartStore((s) => s.setSelectedSlotId);
  const profile = useCartStore((s) => s.profile);

  const [customerName, setCustomerName] = useState(profile.name);
  const [customerPhone, setCustomerPhone] = useState(profile.phone);
  const [selectedAddrIdx, setSelectedAddrIdx] = useState(0);
  const [houseNo, setHouseNo] = useState(profile.savedAddresses[0]?.houseNo ?? "");
  const [street, setStreet] = useState(profile.savedAddresses[0]?.street ?? "");
  const [landmark, setLandmark] = useState(profile.savedAddresses[0]?.landmark ?? "");
  const [area, setArea] = useState(profile.savedAddresses[0]?.area ?? "Indiranagar");
  const [pincode, setPincode] = useState(profile.savedAddresses[0]?.pincode ?? "560038");
  const [instructions, setInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [submitting, setSubmitting] = useState(false);

  const rest = data?.restaurant;
  const slots = data?.slots ?? [];
  const coupons = data?.coupons ?? [];
  const mode = rest?.statusOverride ?? "open";
  const modeMeta = RESTAURANT_MODE_META[mode];

  const isScheduled = orderType === "scheduled_delivery" || orderType === "scheduled_pickup";
  const isDelivery = orderType === "delivery" || orderType === "scheduled_delivery";

  const subtotal = items.reduce((s, i) => s + cartEntryUnitPrice(i) * i.quantity, 0);
  const applied = coupons.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.isActive);
  const discount =
    applied && subtotal >= applied.minOrderPaise
      ? applied.discountType === "flat"
        ? Math.min(applied.discountValue, subtotal)
        : Math.min(Math.round((subtotal * applied.discountValue) / 100), applied.maxDiscountPaise ?? subtotal)
      : 0;
  const packagingFee = rest?.packagingFeePaise ?? 1500;
  const deliveryFee = isDelivery && subtotal < (rest?.freeDeliveryAbovePaise ?? 49900) ? (rest?.deliveryFeePaise ?? 3500) : 0;
  const tax = Math.round((Math.max(0, subtotal - discount) * (rest?.gstRatePercent ?? 5)) / 100);
  const total = Math.max(0, subtotal - discount) + packagingFee + deliveryFee + tax;

  const pickSavedAddress = (idx: number) => {
    setSelectedAddrIdx(idx);
    const addr = profile.savedAddresses[idx];
    if (!addr) return;
    setHouseNo(addr.houseNo);
    setStreet(addr.street);
    setLandmark(addr.landmark ?? "");
    setArea(addr.area);
    setPincode(addr.pincode);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }
    if (isScheduled && !selectedSlotId) {
      toast.error("Please select an available time slot.");
      return;
    }
    if (isDelivery && (!houseNo.trim() || !street.trim())) {
      toast.error("Please enter your delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `zesto_${Date.now()}_${items.length}_${subtotal}`;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType,
          slotId: isScheduled ? selectedSlotId : undefined,
          customerName,
          customerPhone,
          deliveryAddress: isDelivery
            ? { label: "Selected", recipientName: customerName, phone: customerPhone, houseNo, street, landmark, area, pincode }
            : undefined,
          instructions,
          couponCode: applied ? applied.code : undefined,
          paymentMethod,
          idempotencyKey,
          items: items.map((i) => ({
            foodItemId: i.foodItemId,
            variantId: i.variant?.id,
            addonIds: i.addons.map((a) => a.id),
            specialNote: i.specialNote,
            quantity: i.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not place order.");
        setSubmitting(false);
        return;
      }

      confetti({ particleCount: 95, spread: 70, origin: { y: 0.65 }, colors: ["#E83525", "#FFC928", "#087F5B"] });
      clearCart();
      toast.success(`Order #${json.order.orderNumber} confirmed!`, {
        description: "Redirecting to your live tracker...",
      });
      router.push(`/track/${json.order.id}`);
    } catch {
      toast.error("Network error while placing order. Please retry.");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-extrabold text-3xl text-charcoal">Nothing to check out yet</h1>
        <p className="text-sm text-slate-warm">Pick a few delicious dishes first!</p>
        <Link href="/menu" className="inline-flex rounded-full bg-chilli text-white px-7 py-3 font-extrabold text-sm shadow-tactile">
          Go to Menu
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handlePlaceOrder} className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-24">
      <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-warm hover:text-chilli mb-5">
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-charcoal">
          Checkout
        </h1>
        <span className={cn("inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold", modeMeta.badgeClass)}>
          <span className={cn("h-2 w-2 rounded-full", modeMeta.dotClass)} />
          Kitchen: {modeMeta.label}
        </span>
      </div>

      {!modeMeta.allowImmediate && (
        <div className="mb-6 rounded-2xl bg-tangerine-soft border border-tangerine/30 p-4 flex items-center gap-3 text-sm font-semibold text-[#943B08]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          Immediate orders are currently unavailable ({modeMeta.label}). Please switch to a Scheduled Slot below!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Checkout Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Fulfillment Mode */}
          <section className="rounded-3xl bg-white border border-line p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-charcoal">1. How would you like it?</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "delivery", label: "Home Delivery", sub: "Now • ~28 min", icon: Bike },
                  { id: "pickup", label: "Pickup", sub: "Self-collect • Free", icon: Store },
                  { id: "scheduled_delivery", label: "Schedule Delivery", sub: "Pick a 30-min slot", icon: Clock },
                  { id: "scheduled_pickup", label: "Schedule Pickup", sub: "Pre-order takeaway", icon: Clock },
                ] as { id: OrderType; label: string; sub: string; icon: typeof Bike }[]
              ).map(({ id, label, sub, icon: Icon }) => {
                const active = orderType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOrderType(id)}
                    className={cn(
                      "rounded-2xl border-2 p-3.5 text-left transition cursor-pointer flex items-start gap-2.5",
                      active ? "border-chilli bg-chilli-soft/45" : "border-line bg-cream/40 hover:border-charcoal/25"
                    )}
                  >
                    <Icon className={cn("w-5 h-5 shrink-0 mt-0.5", active ? "text-chilli" : "text-slate-warm")} />
                    <div>
                      <p className="font-display font-bold text-sm text-charcoal leading-tight">{label}</p>
                      <p className="text-[11px] text-slate-warm mt-0.5">{sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Smart Time Slot Picker */}
            {isScheduled && (
              <div className="pt-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-charcoal">
                    Select Smart Time Slot (Atomic Live Capacity)
                  </p>
                  <div className="flex items-center gap-3 text-[10px] font-bold">
                    <span className="text-leaf-dark">● Available</span>
                    <span className="text-tangerine">● Limited</span>
                    <span className="text-chilli">● Full</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {slots.map((slot) => {
                    const booked = isDelivery ? slot.bookedDeliveryOrders : slot.bookedPickupOrders;
                    const max = isDelivery ? slot.maxDeliveryOrders : slot.maxPickupOrders;
                    const remaining = Math.max(0, max - booked);
                    const state = slot.isBlocked
                      ? "blocked"
                      : remaining === 0
                      ? "full"
                      : remaining <= 2
                      ? "limited"
                      : "available";
                    const disabled = state === "full" || state === "blocked";
                    const selected = selectedSlotId === slot.id;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedSlotId(slot.id)}
                        className={cn(
                          "rounded-2xl border-2 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition",
                          disabled
                            ? "bg-sand/70 border-line text-slate-warm cursor-not-allowed opacity-70"
                            : selected
                            ? "border-charcoal bg-mango-soft text-charcoal cursor-pointer"
                            : "border-line bg-white hover:border-leaf cursor-pointer"
                        )}
                      >
                        <div>
                          <p className="text-xs font-bold">{slot.label}</p>
                          <p className="text-[10px] text-slate-warm">{slot.dateLabel}</p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase",
                            state === "available" && "bg-leaf-soft text-leaf-dark",
                            state === "limited" && "bg-tangerine-soft text-[#A8440A]",
                            state === "full" && "bg-chilli-soft text-chilli-dark",
                            state === "blocked" && "bg-sand-deep text-charcoal"
                          )}
                        >
                          {state === "available" ? `${remaining} left` : state === "limited" ? `Only ${remaining}` : state}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 2. Customer Info & Address */}
          <section className="rounded-3xl bg-white border border-line p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-charcoal flex items-center gap-2">
              <MapPin className="w-5 h-5 text-chilli" /> 2. Your Details {isDelivery && "& Address"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name"
                className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm font-medium focus:outline-none focus:border-chilli"
              />
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 Phone Number"
                className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm font-medium focus:outline-none focus:border-chilli"
              />
            </div>

            {isDelivery && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {profile.savedAddresses.map((addr, idx) => (
                    <button
                      key={addr.label}
                      type="button"
                      onClick={() => pickSavedAddress(idx)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer",
                        selectedAddrIdx === idx
                          ? "bg-charcoal text-mango border-charcoal"
                          : "bg-sand text-charcoal border-line"
                      )}
                    >
                      {addr.label}: {addr.area}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={houseNo}
                    onChange={(e) => setHouseNo(e.target.value)}
                    placeholder="House / Flat No."
                    className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm focus:outline-none focus:border-chilli"
                  />
                  <input
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Street / Road"
                    className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm focus:outline-none focus:border-chilli"
                  />
                  <input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Nearby Landmark (optional)"
                    className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm focus:outline-none focus:border-chilli"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Area"
                      className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm focus:outline-none focus:border-chilli"
                    />
                    <input
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="Pincode"
                      className="h-11 rounded-2xl bg-cream/60 border border-line px-4 text-sm focus:outline-none focus:border-chilli"
                    />
                  </div>
                </div>
              </div>
            )}

            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Delivery instructions (e.g. leave with guard, ring bell twice)"
              className="w-full rounded-2xl bg-cream/60 border border-line px-4 py-2.5 text-sm focus:outline-none focus:border-chilli"
            />
          </section>

          {/* 3. Payment Method */}
          <section className="rounded-3xl bg-white border border-line p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl text-charcoal">3. Payment Method</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft text-leaf-dark px-2.5 py-0.5 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" /> Sandbox Safe Mode
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: "upi", title: "UPI Pay", sub: "GPay / PhonePe (Sandbox)", icon: Smartphone },
                  { id: "razorpay", title: "Razorpay Online", sub: "Cards & NetBanking (Test)", icon: CreditCard },
                  { id: "cod", title: "Cash on Delivery", sub: "Pay rider on arrival", icon: Banknote },
                ] as { id: PaymentMethod; title: string; sub: string; icon: typeof Smartphone }[]
              ).map(({ id, title, sub, icon: Icon }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={cn(
                      "rounded-2xl border-2 p-4 text-left transition cursor-pointer space-y-1.5",
                      active ? "border-leaf bg-leaf-soft/50" : "border-line bg-cream/40"
                    )}
                  >
                    <Icon className={cn("w-5 h-5", active ? "text-leaf-dark" : "text-slate-warm")} />
                    <p className="font-display font-bold text-sm text-charcoal">{title}</p>
                    <p className="text-[11px] text-slate-warm">{sub}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sticky Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl bg-white border border-line p-5 sm:p-6 shadow-warm space-y-4">
            <h2 className="font-display font-extrabold text-xl text-charcoal">Order Summary</h2>
            <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
              {items.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-charcoal truncate">
                      {item.quantity}× {item.name}
                    </p>
                    {item.variant && (
                      <p className="text-[11px] text-slate-warm">{item.variant.name}</p>
                    )}
                  </div>
                  <span className="font-bold text-charcoal shrink-0">
                    {formatINR(cartEntryUnitPrice(item) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-line">
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code (ZESTO50)"
                className="flex-1 h-10 rounded-full bg-sand px-3.5 text-xs font-bold uppercase border border-line"
              />
              {applied && (
                <span className="inline-flex items-center px-3 rounded-full bg-leaf-soft text-leaf-dark text-[11px] font-bold">
                  Applied
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs pt-2 border-t border-line">
              <div className="flex justify-between text-slate-warm">
                <span>Item Subtotal</span><span className="font-semibold text-charcoal">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-leaf-dark font-bold">
                  <span>Discount ({applied?.code})</span><span>−{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-warm">
                <span>Packaging Charges</span><span className="font-semibold text-charcoal">{formatINR(packagingFee)}</span>
              </div>
              <div className="flex justify-between text-slate-warm">
                <span>Delivery Fee</span>
                <span className="font-semibold text-charcoal">
                  {deliveryFee === 0 ? <span className="text-leaf-dark font-bold">FREE</span> : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-slate-warm">
                <span>GST ({rest?.gstRatePercent ?? 5}%)</span><span className="font-semibold text-charcoal">{formatINR(tax)}</span>
              </div>
              <div className="pt-3 border-t border-line flex justify-between font-display font-extrabold text-xl text-charcoal">
                <span>To Pay</span><span>{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-14 rounded-full bg-chilli hover:bg-chilli-dark disabled:opacity-70 text-white font-extrabold text-base shadow-tactile flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Confirming Order...
                </>
              ) : (
                `Place Order • ${formatINR(total)}`
              )}
            </button>
            <p className="text-[11px] text-center text-slate-warm">
              All prices are re-verified on the server before order confirmation.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
