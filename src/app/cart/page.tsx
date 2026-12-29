"use client";

import Link from "next/link";
import { ArrowRight, Plus, Minus, Trash2, ShoppingBag, Tag } from "lucide-react";
import { toast } from "sonner";
import { cartEntryUnitPrice, useCartStore } from "@/lib/store/cart-store";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { formatINR } from "@/lib/utils";
import { VegBadge } from "@/components/ui/FoodBadges";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const couponCode = useCartStore((s) => s.couponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const { data } = useZestoData();

  const rest = data?.restaurant;
  const coupons = data?.coupons ?? [];
  const subtotal = items.reduce((s, i) => s + cartEntryUnitPrice(i) * i.quantity, 0);
  const applied = coupons.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.isActive);
  const discount =
    applied && subtotal >= applied.minOrderPaise
      ? applied.discountType === "flat"
        ? Math.min(applied.discountValue, subtotal)
        : Math.min(Math.round((subtotal * applied.discountValue) / 100), applied.maxDiscountPaise ?? subtotal)
      : 0;
  const packagingFee = items.length ? (rest?.packagingFeePaise ?? 1500) : 0;
  const deliveryFee = items.length && subtotal < (rest?.freeDeliveryAbovePaise ?? 49900) ? (rest?.deliveryFeePaise ?? 3500) : 0;
  const tax = Math.round((Math.max(0, subtotal - discount) * (rest?.gstRatePercent ?? 5)) / 100);
  const total = Math.max(0, subtotal - discount) + packagingFee + deliveryFee + tax;

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <div className="w-24 h-24 mx-auto rounded-[2rem] bg-mango-soft flex items-center justify-center">
          <ShoppingBag className="w-10 h-10 text-chilli" />
        </div>
        <h1 className="font-display font-extrabold text-3xl text-charcoal">Your cart is empty</h1>
        <p className="text-slate-warm text-sm">
          Add something delicious from our menu to get started.
        </p>
        <Link
          href="/menu"
          className="inline-flex items-center gap-2 rounded-full bg-chilli text-white px-7 py-3.5 text-sm font-extrabold shadow-tactile"
        >
          Explore Menu <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-28">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-charcoal">
          Your Shopping Cart
        </h1>
        <button
          onClick={() => {
            clearCart();
            toast("Cart cleared");
          }}
          className="text-xs font-bold text-chilli hover:underline cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-3">
          {items.map((entry) => {
            const unit = cartEntryUnitPrice(entry);
            return (
              <div
                key={entry.key}
                className="flex gap-4 rounded-3xl bg-white border border-line p-4 shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={entry.imageUrl} alt={entry.name} className="w-24 h-24 rounded-2xl object-cover shrink-0 bg-sand" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <VegBadge isVeg={entry.isVeg} />
                      <Link href={`/food/${entry.slug}`} className="font-display font-bold text-lg text-charcoal truncate hover:text-chilli">
                        {entry.name}
                      </Link>
                    </div>
                    <button onClick={() => removeItem(entry.key)} aria-label="Remove item" className="text-slate-warm hover:text-chilli cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {entry.variant && <p className="text-xs text-slate-warm mt-0.5">{entry.variant.name}</p>}
                  {entry.addons.length > 0 && (
                    <p className="text-xs text-leaf-dark font-medium mt-0.5">
                      + {entry.addons.map((a) => a.name).join(", ")}
                    </p>
                  )}
                  {entry.specialNote && (
                    <p className="text-xs italic text-slate-warm mt-1">“{entry.specialNote}”</p>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-display font-extrabold text-lg text-charcoal">
                      {formatINR(unit * entry.quantity)}
                    </span>
                    <div className="inline-flex items-center gap-2.5 rounded-full bg-sand px-2 py-1 border border-line">
                      <button onClick={() => updateQty(entry.key, -1)} className="w-7 h-7 rounded-full bg-white flex items-center justify-center cursor-pointer">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-extrabold min-w-[16px] text-center">{entry.quantity}</span>
                      <button onClick={() => updateQty(entry.key, 1)} className="w-7 h-7 rounded-full bg-white flex items-center justify-center cursor-pointer">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-line p-5 space-y-3">
            <p className="font-display font-bold text-base text-charcoal flex items-center gap-2">
              <Tag className="w-4 h-4 text-chilli" /> Apply Coupon
            </p>
            <div className="flex gap-2">
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Enter ZESTO50"
                className="flex-1 h-11 rounded-full bg-sand border border-line px-4 text-xs font-bold uppercase"
              />
              <button
                onClick={() => toast.success(applied ? `Coupon ${applied.code} active!` : "Check minimum order value")}
                className="px-5 h-11 rounded-full bg-charcoal text-mango text-xs font-extrabold cursor-pointer"
              >
                Apply
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {coupons.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCouponCode(c.code);
                    toast.success(`Selected ${c.code}`);
                  }}
                  className="rounded-full bg-mango-soft border border-mango-deep/25 px-3 py-1 text-[11px] font-bold text-charcoal cursor-pointer"
                >
                  {c.code}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-line p-5 space-y-2.5 text-sm shadow-sm">
            <h2 className="font-display font-bold text-lg text-charcoal mb-2">Bill Summary</h2>
            <div className="flex justify-between text-slate-warm">
              <span>Subtotal</span><span className="font-semibold text-charcoal">{formatINR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-leaf-dark font-bold">
                <span>Discount ({applied?.code})</span><span>−{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-warm">
              <span>Packaging</span><span className="font-semibold text-charcoal">{formatINR(packagingFee)}</span>
            </div>
            <div className="flex justify-between text-slate-warm">
              <span>Delivery</span><span className="font-semibold text-charcoal">{deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-slate-warm">
              <span>GST ({rest?.gstRatePercent ?? 5}%)</span><span className="font-semibold text-charcoal">{formatINR(tax)}</span>
            </div>
            <div className="pt-3 border-t border-line flex justify-between font-display font-extrabold text-xl text-charcoal">
              <span>Total Payable</span><span>{formatINR(total)}</span>
            </div>
            <Link
              href="/checkout"
              className="mt-3 w-full h-13 rounded-full bg-chilli hover:bg-chilli-dark text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-tactile transition"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
