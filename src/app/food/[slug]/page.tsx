"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Flame, Heart, Minus, Plus, AlertCircle, Star } from "lucide-react";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { useCartStore } from "@/lib/store/cart-store";
import { cn, formatINR, SPICE_LABELS } from "@/lib/utils";
import { RatingPill, VegBadge } from "@/components/ui/FoodBadges";
import { FoodCard } from "@/components/food/FoodCard";

export default function FoodDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading } = useZestoData();
  const addItem = useCartStore((s) => s.addItem);
  const addRecentlyViewed = useCartStore((s) => s.addRecentlyViewed);
  const favourites = useCartStore((s) => s.favourites);
  const toggleFavourite = useCartStore((s) => s.toggleFavourite);

  const dish = useMemo(
    () => data?.menu.find((m) => m.slug === slug) ?? null,
    [data, slug]
  );

  const [variantId, setVariantId] = useState("");
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!dish) return;
    const def = dish.variants.find((v) => v.isDefault) ?? dish.variants[0];
    setVariantId(def?.id ?? "");
    addRecentlyViewed(dish.id);
  }, [dish, addRecentlyViewed]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-sand animate-pulse" />
      </div>
    );
  }

  if (!dish) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-extrabold text-3xl text-charcoal">Dish not found</h1>
        <Link href="/menu" className="inline-flex rounded-full bg-chilli text-white px-6 py-3 font-bold text-sm">
          Back to Menu
        </Link>
      </div>
    );
  }

  const selectedVariant = dish.variants.find((v) => v.id === variantId) ?? dish.variants[0];
  const selectedAddons = dish.addons.filter((a) => addonIds.includes(a.id));
  const unitPrice =
    (dish.discountPricePaise ?? dish.pricePaise) +
    (selectedVariant?.priceDeltaPaise ?? 0) +
    selectedAddons.reduce((s, a) => s + a.pricePaise, 0);

  const related = (data?.menu ?? []).filter(
    (m) => m.categorySlug === dish.categorySlug && m.id !== dish.id
  ).slice(0, 4);
  const dishReviews = (data?.reviews ?? []).filter((r) => r.foodItemId === dish.id);
  const isFav = favourites.includes(dish.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28">
      <Link
        href="/menu"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-warm hover:text-chilli mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Photo */}
        <div className="lg:col-span-6">
          <div className="relative aspect-square rounded-[2.5rem] overflow-hidden border border-line shadow-warm-lg bg-sand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dish.imageUrl} alt={dish.name} className="w-full h-full object-cover" />
            <button
              onClick={() => toggleFavourite(dish.id)}
              aria-label="Save dish"
              className={cn(
                "absolute top-5 right-5 h-12 w-12 rounded-full flex items-center justify-center shadow-warm transition",
                isFav ? "bg-chilli text-white" : "bg-white text-charcoal"
              )}
            >
              <Heart className={cn("w-5 h-5", isFav && "fill-white")} />
            </button>
            <div className="absolute bottom-5 left-5 flex items-center gap-2">
              <RatingPill rating={dish.rating} count={dish.reviewCount} />
              <span className="rounded-full bg-charcoal/85 text-cream px-3 py-1 text-xs font-bold">
                {dish.servingInfo}
              </span>
            </div>
          </div>
        </div>

        {/* Details & Customization */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <VegBadge isVeg={dish.isVeg} />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-warm">
                {dish.categorySlug.replace("-", " ")}
              </span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-charcoal">
              {dish.name}
            </h1>
            <p className="text-slate-warm text-base leading-relaxed">{dish.description}</p>

            <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-line px-3 py-1">
                <Clock className="w-3.5 h-3.5 text-leaf" /> {dish.prepTimeMins} min prep
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-line px-3 py-1">
                <Flame className="w-3.5 h-3.5 text-tangerine" /> {SPICE_LABELS[dish.spiceLevel]}
              </span>
              <span className="rounded-full bg-white border border-line px-3 py-1">
                ~{dish.calories} kcal
              </span>
              {dish.allergens.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-tangerine-soft text-[#A8440A] px-3 py-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {dish.allergens.join(", ")}
                </span>
              )}
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-2.5">
            <h2 className="font-display font-bold text-lg text-charcoal">Portion Size</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dish.variants.map((v) => {
                const active = v.id === selectedVariant?.id;
                const vp = (dish.discountPricePaise ?? dish.pricePaise) + v.priceDeltaPaise;
                return (
                  <button
                    key={v.id}
                    onClick={() => setVariantId(v.id)}
                    className={cn(
                      "rounded-2xl border-2 px-4 py-3.5 flex items-center justify-between transition cursor-pointer",
                      active ? "border-chilli bg-white shadow-sm" : "border-line bg-white/70"
                    )}
                  >
                    <span className="text-sm font-bold text-charcoal">{v.name}</span>
                    <span className="font-display font-extrabold text-chilli">{formatINR(vp)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add-ons */}
          {dish.addons.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="font-display font-bold text-lg text-charcoal">Extra Toppings & Add-ons</h2>
              <div className="space-y-2">
                {dish.addons.map((a) => {
                  const checked = addonIds.includes(a.id);
                  return (
                    <label
                      key={a.id}
                      className={cn(
                        "flex items-center justify-between rounded-2xl border px-4 py-3 cursor-pointer transition",
                        checked ? "border-leaf bg-leaf-soft/50" : "border-line bg-white"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setAddonIds((prev) =>
                              prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                            )
                          }
                          className="accent-[#087F5B]"
                        />
                        <VegBadge isVeg={a.isVeg} />
                        <span className="text-sm font-semibold">{a.name}</span>
                      </span>
                      <span className="text-sm font-bold">+{formatINR(a.pricePaise)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Note */}
          <div className="space-y-2">
            <label className="font-display font-bold text-sm text-charcoal block">
              Cooking Instructions
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Less spice, extra raita, no garlic..."
              className="w-full rounded-2xl bg-white border border-line px-4 py-3 text-sm focus:outline-none focus:border-chilli"
            />
          </div>

          {/* Add to Cart Bar */}
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center gap-3 rounded-full bg-white border border-line px-3 py-2">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-full bg-sand flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-display font-extrabold text-base min-w-[22px] text-center">
                {qty}
              </span>
              <button
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="w-8 h-8 rounded-full bg-sand flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              disabled={!dish.inStock}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                addItem(dish, {
                  variant: selectedVariant,
                  addons: selectedAddons,
                  specialNote: note,
                  quantity: qty,
                  origin: { x: rect.left + rect.width / 2, y: rect.top },
                });
                toast.success(`Added ${qty}× ${dish.name} to cart`);
              }}
              className={cn(
                "flex-1 h-14 rounded-full font-extrabold text-base shadow-tactile transition cursor-pointer",
                dish.inStock
                  ? "bg-chilli hover:bg-chilli-dark text-white"
                  : "bg-sand text-slate-warm cursor-not-allowed"
              )}
            >
              {dish.inStock ? `Add to Cart • ${formatINR(unitPrice * qty)}` : "Out of Stock"}
            </button>
          </div>

          {/* Dish Reviews */}
          {dishReviews.length > 0 && (
            <div className="pt-4 border-t border-line space-y-3">
              <h3 className="font-display font-bold text-lg text-charcoal">Recent Reviews</h3>
              {dishReviews.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white border border-line p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-charcoal">{r.authorName}</span>
                    <span className="inline-flex items-center gap-0.5 text-mango-deep font-bold">
                      <Star className="w-3.5 h-3.5 fill-mango text-mango" /> {r.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-slate-warm">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Related Dishes */}
      {related.length > 0 && (
        <div className="mt-16 pt-12 border-t border-line">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal mb-6">
            You Might Also Love
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((r) => (
              <FoodCard key={r.id} dish={r} compact />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
