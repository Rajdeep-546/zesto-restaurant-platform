"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Tag, Truck } from "lucide-react";
import { toast } from "sonner";
import { cartEntryUnitPrice, useCartStore } from "@/lib/store/cart-store";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { formatINR } from "@/lib/utils";
import { VegBadge } from "@/components/ui/FoodBadges";

export function CartDrawer() {
  const open = useCartStore((s) => s.cartDrawerOpen);
  const setOpen = useCartStore((s) => s.setCartDrawerOpen);
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const couponCode = useCartStore((s) => s.couponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const addItem = useCartStore((s) => s.addItem);

  const { data } = useZestoData();
  const rest = data?.restaurant;
  const coupons = data?.coupons ?? [];

  const subtotal = items.reduce((s, i) => s + cartEntryUnitPrice(i) * i.quantity, 0);
  const freeAbove = rest?.freeDeliveryAbovePaise ?? 49900;
  const remainingForFree = Math.max(0, freeAbove - subtotal);
  const freeProgress = Math.min(100, (subtotal / Math.max(1, freeAbove)) * 100);

  const appliedCoupon = coupons.find(
    (c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.isActive
  );
  const discount =
    appliedCoupon && subtotal >= appliedCoupon.minOrderPaise
      ? appliedCoupon.discountType === "flat"
        ? Math.min(appliedCoupon.discountValue, subtotal)
        : Math.min(
            Math.round((subtotal * appliedCoupon.discountValue) / 100),
            appliedCoupon.maxDiscountPaise ?? subtotal
          )
      : 0;

  const packagingFee = items.length > 0 ? (rest?.packagingFeePaise ?? 1500) : 0;
  const deliveryFee = items.length > 0 && subtotal < freeAbove ? (rest?.deliveryFeePaise ?? 3500) : 0;
  const tax = Math.round(((Math.max(0, subtotal - discount)) * (rest?.gstRatePercent ?? 5)) / 100);
  const total = Math.max(0, subtotal - discount) + packagingFee + deliveryFee + tax;

  const suggestedAddons = (data?.menu ?? []).filter(
    (m) =>
      m.inStock &&
      (m.categorySlug === "beverages" || m.categorySlug === "desserts") &&
      !items.some((ci) => ci.foodItemId === m.id)
  ).slice(0, 2);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[75] flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-charcoal/55 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md h-full bg-cream flex flex-col shadow-warm-lg border-l border-line"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-9 w-9 rounded-xl bg-chilli text-white flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display font-extrabold text-lg text-charcoal leading-none">
                    Your Bag
                  </h2>
                  <p className="text-xs text-slate-warm mt-0.5">
                    {items.reduce((s, i) => s + i.quantity, 0)} items selected
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    onClick={() => {
                      clearCart();
                      toast("Cart cleared");
                    }}
                    className="text-xs font-bold text-slate-warm hover:text-chilli transition cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close cart"
                  className="h-9 w-9 rounded-full bg-sand flex items-center justify-center text-charcoal hover:bg-sand-deep cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Free Delivery Progress */}
            {items.length > 0 && (
              <div className="px-5 py-3 bg-leaf-soft/70 border-b border-leaf/15">
                <div className="flex items-center justify-between text-xs font-bold text-leaf-dark mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    {remainingForFree === 0
                      ? "Awesome! You unlocked FREE delivery"
                      : `Add ${formatINR(remainingForFree)} more for FREE delivery`}
                  </span>
                  <span>{Math.round(freeProgress)}%</span>
                </div>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${freeProgress}%` }}
                    className="h-full rounded-full bg-leaf"
                  />
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-20 h-20 rounded-3xl bg-mango-soft flex items-center justify-center text-charcoal">
                    <ShoppingBag className="w-9 h-9 text-chilli" />
                  </div>
                  <div>
                    <p className="font-display font-extrabold text-xl text-charcoal">
                      Your bag is feeling light
                    </p>
                    <p className="text-sm text-slate-warm mt-1 max-w-xs">
                      Explore sizzling biryanis, royal thalis, burgers, and street-style momos.
                    </p>
                  </div>
                  <Link
                    href="/menu"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-2 rounded-full bg-chilli text-white px-6 py-3 text-sm font-extrabold shadow-tactile"
                  >
                    Browse Menu <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <>
                  {/* Items */}
                  <div className="space-y-3">
                    {items.map((entry) => {
                      const unit = cartEntryUnitPrice(entry);
                      return (
                        <div
                          key={entry.key}
                          className="flex gap-3 rounded-2xl bg-white border border-line p-3"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={entry.imageUrl}
                            alt={entry.name}
                            className="w-16 h-16 rounded-xl object-cover shrink-0 bg-sand"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <VegBadge isVeg={entry.isVeg} />
                                <p className="font-display font-bold text-sm text-charcoal truncate">
                                  {entry.name}
                                </p>
                              </div>
                              <button
                                onClick={() => removeItem(entry.key)}
                                aria-label={`Remove ${entry.name}`}
                                className="text-slate-warm/70 hover:text-chilli cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {entry.variant && (
                              <p className="text-[11px] text-slate-warm mt-0.5">{entry.variant.name}</p>
                            )}
                            {entry.addons.length > 0 && (
                              <p className="text-[11px] text-leaf-dark font-medium truncate">
                                + {entry.addons.map((a) => a.name).join(", ")}
                              </p>
                            )}
                            <div className="mt-2 flex items-center justify-between">
                              <span className="font-display font-extrabold text-sm text-charcoal">
                                {formatINR(unit * entry.quantity)}
                              </span>
                              <div className="inline-flex items-center gap-2 rounded-full bg-sand px-1.5 py-0.5 border border-line">
                                <button
                                  onClick={() => updateQty(entry.key, -1)}
                                  className="w-6 h-6 rounded-full bg-white flex items-center justify-center cursor-pointer"
                                  aria-label="Decrease"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-extrabold min-w-[14px] text-center">
                                  {entry.quantity}
                                </span>
                                <button
                                  onClick={() => updateQty(entry.key, 1)}
                                  className="w-6 h-6 rounded-full bg-white flex items-center justify-center cursor-pointer"
                                  aria-label="Increase"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Quick Coupon Chips */}
                  <div className="rounded-2xl bg-white border border-line p-3.5 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-charcoal">
                      <Tag className="w-3.5 h-3.5 text-chilli" /> Apply Offer Code
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {coupons.map((c) => {
                        const active = couponCode.toUpperCase() === c.code;
                        return (
                          <button
                            key={c.id}
                            onClick={() => {
                              setCouponCode(active ? "" : c.code);
                              if (!active) toast.success(`Applied ${c.code}`);
                            }}
                            className={`rounded-full px-3 py-1 text-[11px] font-bold border transition cursor-pointer ${
                              active
                                ? "bg-charcoal text-mango border-charcoal"
                                : "bg-mango-soft text-charcoal border-mango-deep/30 hover:bg-mango"
                            }`}
                          >
                            {c.code} • {c.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pair With Suggestions */}
                  {suggestedAddons.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-warm">
                        Complete Your Meal
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {suggestedAddons.map((s) => (
                          <button
                            key={s.id}
                            onClick={() => {
                              addItem(s);
                              toast.success(`Added ${s.name}`);
                            }}
                            className="flex items-center gap-2 rounded-2xl bg-white border border-line p-2 text-left hover:border-chilli transition cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={s.imageUrl} alt={s.name} className="w-10 h-10 rounded-xl object-cover" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-charcoal truncate">{s.name}</p>
                              <p className="text-[11px] font-extrabold text-chilli">
                                {formatINR(s.discountPricePaise ?? s.pricePaise)}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bill Breakdown */}
                  <div className="rounded-2xl bg-white border border-line p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-warm">
                      <span>Item Subtotal</span>
                      <span className="font-semibold text-charcoal">{formatINR(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-leaf-dark font-bold">
                        <span>Coupon ({appliedCoupon?.code})</span>
                        <span>−{formatINR(discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-warm">
                      <span>Packaging Charges</span>
                      <span className="font-semibold text-charcoal">{formatINR(packagingFee)}</span>
                    </div>
                    <div className="flex justify-between text-slate-warm">
                      <span>Delivery Fee</span>
                      <span className="font-semibold text-charcoal">
                        {deliveryFee === 0 ? <span className="text-leaf-dark font-bold">FREE</span> : formatINR(deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-warm">
                      <span>GST ({rest?.gstRatePercent ?? 5}%)</span>
                      <span className="font-semibold text-charcoal">{formatINR(tax)}</span>
                    </div>
                    <div className="pt-2 border-t border-line flex justify-between font-display font-extrabold text-base text-charcoal">
                      <span>To Pay</span>
                      <span>{formatINR(total)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer Checkout CTA */}
            {items.length > 0 && (
              <div className="p-4 bg-white border-t border-line flex gap-2.5">
                <Link
                  href="/cart"
                  onClick={() => setOpen(false)}
                  className="px-4 h-12 rounded-full border border-line bg-sand text-charcoal font-bold text-sm flex items-center justify-center hover:bg-sand-deep transition"
                >
                  Full Cart
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className="flex-1 h-12 rounded-full bg-chilli hover:bg-chilli-dark text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-tactile transition"
                >
                  Checkout • {formatINR(total)} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
