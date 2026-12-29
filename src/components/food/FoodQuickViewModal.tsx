"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { X, Clock, Flame, Plus, Minus, Heart, ExternalLink, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/lib/store/cart-store";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn, formatINR, SPICE_LABELS } from "@/lib/utils";
import { RatingPill, VegBadge } from "@/components/ui/FoodBadges";

export function FoodQuickViewModal() {
  const quickViewSlug = useCartStore((s) => s.quickViewSlug);
  const openQuickView = useCartStore((s) => s.openQuickView);
  const addItem = useCartStore((s) => s.addItem);
  const addRecentlyViewed = useCartStore((s) => s.addRecentlyViewed);
  const favourites = useCartStore((s) => s.favourites);
  const toggleFavourite = useCartStore((s) => s.toggleFavourite);

  const { data } = useZestoData();
  const dish = useMemo(
    () => data?.menu.find((m) => m.slug === quickViewSlug) ?? null,
    [data, quickViewSlug]
  );

  const [variantId, setVariantId] = useState<string>("");
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!dish) return;
    const defVar = dish.variants.find((v) => v.isDefault) ?? dish.variants[0];
    setVariantId(defVar?.id ?? "");
    setAddonIds([]);
    setNote("");
    setQty(1);
    addRecentlyViewed(dish.id);
  }, [dish, addRecentlyViewed]);

  useEffect(() => {
    if (!quickViewSlug) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") openQuickView(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quickViewSlug, openQuickView]);

  const selectedVariant = dish?.variants.find((v) => v.id === variantId) ?? dish?.variants[0];
  const selectedAddons = dish?.addons.filter((a) => addonIds.includes(a.id)) ?? [];
  const unitPrice = dish
    ? (dish.discountPricePaise ?? dish.pricePaise) +
      (selectedVariant?.priceDeltaPaise ?? 0) +
      selectedAddons.reduce((s, a) => s + a.pricePaise, 0)
    : 0;

  const isFav = dish ? favourites.includes(dish.id) : false;

  const handleToggleAddon = (id: string) => {
    setAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!dish || !dish.inStock) return;
    const rect = e.currentTarget.getBoundingClientRect();
    addItem(dish, {
      variant: selectedVariant,
      addons: selectedAddons,
      specialNote: note,
      quantity: qty,
      origin: { x: rect.left + rect.width / 2, y: rect.top },
    });
    toast.success(`${qty}× ${dish.name} added to cart`, {
      description: formatINR(unitPrice * qty),
    });
    openQuickView(null);
  };

  return (
    <AnimatePresence>
      {dish && (
        <div
          className="fixed inset-0 z-[70] flex items-end md:items-center justify-center p-0 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Customize ${dish.name}`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => openQuickView(null)}
            className="absolute inset-0 bg-charcoal/60 backdrop-blur-sm"
          />

          {/* Bottom Sheet / Modal */}
          <motion.div
            initial={{ y: 80, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-t-[2rem] md:rounded-[2rem] bg-cream border border-line overflow-hidden shadow-warm-lg"
          >
            {/* Photo Header */}
            <div className="relative h-56 sm:h-64 w-full shrink-0 bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={dish.imageUrl}
                alt={dish.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/65 via-transparent to-black/25" />

              <div className="absolute top-4 right-4 flex items-center gap-2">
                <button
                  onClick={() => toggleFavourite(dish.id)}
                  aria-label="Toggle favourite"
                  className={cn(
                    "h-10 w-10 rounded-full flex items-center justify-center backdrop-blur-md transition",
                    isFav ? "bg-chilli text-white" : "bg-white/90 text-charcoal"
                  )}
                >
                  <Heart className={cn("w-4 h-4", isFav && "fill-white")} />
                </button>
                <button
                  onClick={() => openQuickView(null)}
                  aria-label="Close customization modal"
                  className="h-10 w-10 rounded-full bg-white/95 text-charcoal flex items-center justify-center hover:bg-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3 text-white">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <VegBadge isVeg={dish.isVeg} />
                    <RatingPill rating={dish.rating} count={dish.reviewCount} />
                    <span className="rounded-full bg-black/45 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold">
                      {dish.servingInfo}
                    </span>
                  </div>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
                    {dish.name}
                  </h2>
                </div>
                <Link
                  href={`/food/${dish.slug}`}
                  onClick={() => openQuickView(null)}
                  className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/90 text-charcoal px-3 py-1.5 text-xs font-bold hover:bg-white shrink-0"
                >
                  Full Page <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Scrollable Options */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              <p className="text-sm text-slate-warm leading-relaxed">{dish.description}</p>

              {/* Quick Meta Chips */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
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
                    <AlertCircle className="w-3.5 h-3.5" /> Contains: {dish.allergens.join(", ")}
                  </span>
                )}
              </div>

              {/* Variants */}
              {dish.variants.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-charcoal">
                      Choose Portion Size
                    </h3>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-chilli bg-chilli-soft px-2 py-0.5 rounded-full">
                      Required
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {dish.variants.map((v) => {
                      const active = v.id === selectedVariant?.id;
                      const variantPrice = (dish.discountPricePaise ?? dish.pricePaise) + v.priceDeltaPaise;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVariantId(v.id)}
                          className={cn(
                            "flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer",
                            active
                              ? "border-chilli bg-white shadow-sm"
                              : "border-line bg-white/70 hover:border-charcoal/25"
                          )}
                        >
                          <span className="text-sm font-bold text-charcoal">{v.name}</span>
                          <span className="text-sm font-extrabold text-chilli">
                            {formatINR(variantPrice)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add-ons */}
              {dish.addons.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-charcoal">
                      Make It Even Better
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-warm">Optional</span>
                  </div>
                  <div className="space-y-2">
                    {dish.addons.map((addon) => {
                      const checked = addonIds.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className={cn(
                            "flex items-center justify-between rounded-2xl border px-4 py-3 cursor-pointer transition",
                            checked
                              ? "border-leaf bg-leaf-soft/50"
                              : "border-line bg-white hover:border-charcoal/25"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleAddon(addon.id)}
                              className="h-4 w-4 accent-[#087F5B] rounded"
                            />
                            <VegBadge isVeg={addon.isVeg} />
                            <span className="text-sm font-semibold text-charcoal">
                              {addon.name}
                            </span>
                          </span>
                          <span className="text-sm font-bold text-charcoal">
                            +{formatINR(addon.pricePaise)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cooking Instructions */}
              <div className="space-y-2">
                <label
                  htmlFor="cooking-note"
                  className="font-display font-bold text-sm text-charcoal block"
                >
                  Special Cooking Instructions
                </label>
                <textarea
                  id="cooking-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="E.g. less oil, extra spicy chutney, no onion..."
                  className="w-full rounded-2xl bg-white border border-line px-4 py-2.5 text-sm text-charcoal placeholder:text-slate-warm/60 focus:outline-none focus:border-chilli"
                />
              </div>
            </div>

            {/* Sticky Bottom Bar */}
            <div className="shrink-0 bg-white border-t border-line px-5 py-4 flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-3 rounded-full bg-sand px-2.5 py-1.5 border border-line">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-charcoal hover:bg-cream cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-display font-extrabold text-base min-w-[20px] text-center">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-charcoal hover:bg-cream cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!dish.inStock}
                onClick={handleAdd}
                className={cn(
                  "flex-1 h-12 rounded-full font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition cursor-pointer",
                  dish.inStock
                    ? "bg-chilli hover:bg-chilli-dark text-white shadow-tactile"
                    : "bg-sand text-slate-warm cursor-not-allowed"
                )}
              >
                {dish.inStock
                  ? `Add to Cart • ${formatINR(unitPrice * qty)}`
                  : "Currently Out of Stock"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
