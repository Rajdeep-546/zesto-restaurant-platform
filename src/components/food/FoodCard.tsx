"use client";

import Link from "next/link";
import { Heart, Plus, Minus, Clock, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import type { FoodItem } from "@/lib/types";
import { useCartStore } from "@/lib/store/cart-store";
import { cn, formatINR } from "@/lib/utils";
import { RatingPill, SpiceMeter, VegBadge } from "@/components/ui/FoodBadges";

export function FoodCard({ dish, compact = false }: { dish: FoodItem; compact?: boolean }) {
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const favourites = useCartStore((s) => s.favourites);
  const toggleFavourite = useCartStore((s) => s.toggleFavourite);
  const openQuickView = useCartStore((s) => s.openQuickView);

  const isFav = favourites.includes(dish.id);
  const matchingEntries = items.filter((i) => i.foodItemId === dish.id);
  const totalQty = matchingEntries.reduce((s, e) => s + e.quantity, 0);
  const hasDiscount = typeof dish.discountPricePaise === "number" && dish.discountPricePaise < dish.pricePaise;
  const activePrice = dish.discountPricePaise ?? dish.pricePaise;
  const pctOff = hasDiscount
    ? Math.round(((dish.pricePaise - activePrice) / dish.pricePaise) * 100)
    : 0;

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (!dish.inStock) {
      toast.error(`${dish.name} is temporarily out of stock.`);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    addItem(dish, {
      origin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    });
    toast.success(`Added ${dish.name} to cart`, {
      description: formatINR(activePrice),
      duration: 1800,
    });
  };

  const handleDecrement = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const last = matchingEntries[matchingEntries.length - 1];
    if (last) updateQty(last.key, -1);
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      className={cn(
        "group relative flex flex-col rounded-3xl bg-white border border-line overflow-hidden shadow-[0_8px_24px_-16px_rgba(27,27,25,0.16)] hover:shadow-warm transition-shadow",
        !dish.inStock && "opacity-80"
      )}
    >
      {/* Image Stage */}
      <button
        type="button"
        onClick={() => openQuickView(dish.slug)}
        className={cn(
          "relative w-full overflow-hidden bg-sand text-left cursor-pointer",
          compact ? "aspect-[4/3]" : "aspect-[5/4]"
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dish.imageUrl}
          alt={dish.name}
          loading="lazy"
          className={cn(
            "w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105",
            !dish.inStock && "grayscale-[65%]"
          )}
        />

        {/* Subtle gradient scrim for top pills */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-chilli text-white px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm">
              {pctOff}% OFF
            </span>
          )}
          {dish.isTodaysSpecial && !hasDiscount && (
            <span className="inline-flex items-center gap-1 rounded-full bg-mango text-charcoal px-2.5 py-0.5 text-[11px] font-extrabold">
              <Sparkles className="w-3 h-3" /> Special
            </span>
          )}
          {dish.isBestseller && !compact && (
            <span className="rounded-full bg-charcoal text-cream px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
              Bestseller
            </span>
          )}
        </div>

        {/* Favourite Heart */}
        <span
          role="button"
          tabIndex={0}
          aria-label={isFav ? "Remove from favourites" : "Save to favourites"}
          onClick={(e) => {
            e.stopPropagation();
            toggleFavourite(dish.id);
            toast(isFav ? "Removed from favourites" : "Saved to favourites", { duration: 1400 });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              toggleFavourite(dish.id);
            }
          }}
          className={cn(
            "absolute top-3 right-3 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-90",
            isFav ? "bg-chilli text-white" : "bg-white/90 text-charcoal hover:bg-white"
          )}
        >
          <Heart className={cn("w-4 h-4", isFav && "fill-white")} />
        </span>

        {/* Bottom Rating & Time */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
          <RatingPill rating={dish.rating} />
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-sm px-2 py-0.5 text-[11px] font-bold text-charcoal">
            <Clock className="w-3 h-3 text-leaf" />
            {dish.prepTimeMins} min
          </span>
        </div>

        {/* Sold Out Veil */}
        {!dish.inStock && (
          <div className="absolute inset-0 bg-charcoal/45 flex items-center justify-center">
            <span className="rounded-full bg-charcoal text-mango px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider">
              Out of Stock
            </span>
          </div>
        )}
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 gap-2">
        <div className="flex items-start gap-2">
          <VegBadge isVeg={dish.isVeg} className="mt-1" />
          <Link
            href={`/food/${dish.slug}`}
            className="font-display font-bold text-base sm:text-[17px] leading-snug text-charcoal hover:text-chilli transition-colors line-clamp-1"
          >
            {dish.name}
          </Link>
        </div>

        <p className="text-xs sm:text-[13px] text-slate-warm line-clamp-2 leading-relaxed flex-1">
          {dish.shortDescription}
        </p>

        {dish.spiceLevel > 0 && (
          <div className="pt-0.5">
            <SpiceMeter level={dish.spiceLevel} showLabel />
          </div>
        )}

        {/* Price + Action Row */}
        <div className="pt-2 mt-auto flex items-center justify-between gap-2 border-t border-line/70">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display font-extrabold text-lg text-charcoal">
              {formatINR(activePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-warm/75 line-through font-medium">
                {formatINR(dish.pricePaise)}
              </span>
            )}
          </div>

          {!dish.inStock ? (
            <button
              disabled
              className="rounded-full bg-sand text-slate-warm px-3.5 py-2 text-xs font-bold cursor-not-allowed"
            >
              Sold out
            </button>
          ) : totalQty === 0 ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex items-center gap-1 rounded-full bg-chilli hover:bg-chilli-dark text-white px-4 py-2 text-xs font-extrabold tracking-wide shadow-tactile-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
              ADD
            </button>
          ) : (
            <div className="inline-flex items-center rounded-full bg-leaf text-white px-1.5 py-1 gap-2 shadow-tactile-sm">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={handleDecrement}
                className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <motion.span
                key={totalQty}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="text-xs font-extrabold min-w-[14px] text-center"
              >
                {totalQty}
              </motion.span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={handleQuickAdd}
                className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
}
