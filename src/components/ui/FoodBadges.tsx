"use client";

import { Flame, Star } from "lucide-react";
import { cn, SPICE_LABELS } from "@/lib/utils";

export function VegBadge({ isVeg, className }: { isVeg: boolean; className?: string }) {
  return (
    <span
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      aria-label={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      className={cn(
        "fssai-badge",
        isVeg ? "border-leaf" : "border-chilli",
        className
      )}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          isVeg ? "bg-leaf" : "bg-chilli"
        )}
      />
    </span>
  );
}

export function SpiceMeter({ level, showLabel = false }: { level: 0 | 1 | 2 | 3; showLabel?: boolean }) {
  if (level === 0) {
    return showLabel ? (
      <span className="text-[11px] font-semibold text-leaf-dark bg-leaf-soft px-2 py-0.5 rounded-full">
        Mild & Fresh
      </span>
    ) : null;
  }
  return (
    <span
      className="inline-flex items-center gap-0.5"
      title={`Spice: ${SPICE_LABELS[level]}`}
      aria-label={`Spice level ${SPICE_LABELS[level]}`}
    >
      {[1, 2, 3].map((i) => (
        <Flame
          key={i}
          className={cn(
            "w-3 h-3",
            i <= level
              ? level === 3
                ? "fill-chilli text-chilli"
                : "fill-tangerine text-tangerine"
              : "text-line"
          )}
        />
      ))}
      {showLabel && (
        <span className="ml-1 text-[11px] font-semibold text-slate-warm">
          {SPICE_LABELS[level]}
        </span>
      )}
    </span>
  );
}

export function RatingPill({ rating, count }: { rating: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-mango px-2 py-0.5 text-[11px] font-bold text-charcoal">
      <Star className="w-3 h-3 fill-charcoal text-charcoal" />
      <span>{rating.toFixed(1)}</span>
      {typeof count === "number" && count > 0 && (
        <span className="font-medium opacity-75">({count})</span>
      )}
    </span>
  );
}
