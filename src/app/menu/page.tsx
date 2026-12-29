"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Heart, RotateCcw, Sparkles } from "lucide-react";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { useCartStore } from "@/lib/store/cart-store";
import { cn, SPICE_LABELS } from "@/lib/utils";
import { FoodCard } from "@/components/food/FoodCard";

function MenuContent() {
  const params = useSearchParams();
  const initialCat = params.get("category") ?? "all";
  const initialTab = params.get("tab") ?? "";

  const { data, loading } = useZestoData();
  const favourites = useCartStore((s) => s.favourites);
  const recentlyViewed = useCartStore((s) => s.recentlyViewed);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCat);
  const [diet, setDiet] = useState<"all" | "veg" | "nonveg">("all");
  const [spice, setSpice] = useState<number | "all">("all");
  const [sortBy, setSortBy] = useState<"popular" | "price_asc" | "price_desc" | "rating">("popular");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onlyFavs, setOnlyFavs] = useState(initialTab === "favourites");

  const menu = data?.menu ?? [];
  const categories = data?.categories ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = menu.filter((m) => m.isActive);
    if (onlyFavs) list = list.filter((m) => favourites.includes(m.id));
    if (category !== "all") list = list.filter((m) => m.categorySlug === category);
    if (diet === "veg") list = list.filter((m) => m.isVeg);
    if (diet === "nonveg") list = list.filter((m) => !m.isVeg);
    if (spice !== "all") list = list.filter((m) => m.spiceLevel === spice);
    if (inStockOnly) list = list.filter((m) => m.inStock);
    if (q) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.shortDescription.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q)) ||
          m.categorySlug.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => (a.discountPricePaise ?? a.pricePaise) - (b.discountPricePaise ?? b.pricePaise));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => (b.discountPricePaise ?? b.pricePaise) - (a.discountPricePaise ?? a.pricePaise));
    } else if (sortBy === "rating") {
      sorted.sort((a, b) => b.rating - a.rating);
    } else {
      sorted.sort((a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)) || b.reviewCount - a.reviewCount);
    }
    return sorted;
  }, [menu, query, category, diet, spice, sortBy, inStockOnly, onlyFavs, favourites]);

  const recentItems = useMemo(
    () =>
      recentlyViewed
        .map((id) => menu.find((m) => m.id === id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .slice(0, 4),
    [recentlyViewed, menu]
  );

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setDiet("all");
    setSpice("all");
    setSortBy("popular");
    setInStockOnly(false);
    setOnlyFavs(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mango-soft text-charcoal px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-chilli" /> {menu.length} Fresh Dishes
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-charcoal">
            Our Full Menu
          </h1>
          <p className="text-slate-warm text-sm sm:text-base mt-1">
            Tap any dish to customize portion size, add-ons, and cooking instructions.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-warm absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search biryani, momos, dosa..."
            aria-label="Search food menu"
            className="w-full h-12 rounded-full bg-white border border-line pl-11 pr-4 text-sm font-medium text-charcoal placeholder:text-slate-warm/65 shadow-sm focus:outline-none focus:border-chilli"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-5">
        <button
          onClick={() => {
            setCategory("all");
            setOnlyFavs(false);
          }}
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-xs font-bold border transition cursor-pointer",
            category === "all" && !onlyFavs
              ? "bg-charcoal text-cream border-charcoal"
              : "bg-white text-charcoal border-line hover:border-charcoal/30"
          )}
        >
          All ({menu.length})
        </button>
        <button
          onClick={() => setOnlyFavs((v) => !v)}
          className={cn(
            "shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border transition cursor-pointer",
            onlyFavs
              ? "bg-chilli text-white border-chilli"
              : "bg-white text-charcoal border-line hover:border-chilli/40"
          )}
        >
          <Heart className={cn("w-3.5 h-3.5", onlyFavs && "fill-white")} />
          Favourites ({favourites.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setCategory(cat.slug);
              setOnlyFavs(false);
            }}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-xs font-bold border transition cursor-pointer",
              category === cat.slug && !onlyFavs
                ? "bg-chilli text-white border-chilli"
                : "bg-white text-charcoal border-line hover:border-charcoal/30"
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="rounded-3xl bg-white border border-line p-3.5 mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-warm mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filter:
          </span>
          {(["all", "veg", "nonveg"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDiet(d)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer border",
                diet === d
                  ? d === "veg"
                    ? "bg-leaf text-white border-leaf"
                    : d === "nonveg"
                    ? "bg-chilli text-white border-chilli"
                    : "bg-charcoal text-cream border-charcoal"
                  : "bg-sand/60 text-charcoal border-transparent hover:border-line"
              )}
            >
              {d === "all" ? "Any Diet" : d === "veg" ? "Veg" : "Non-Veg"}
            </button>
          ))}

          <select
            value={spice}
            onChange={(e) => setSpice(e.target.value === "all" ? "all" : Number(e.target.value))}
            aria-label="Filter by spice level"
            className="rounded-full bg-sand/70 border border-line px-3 py-1 text-xs font-bold text-charcoal focus:outline-none"
          >
            <option value="all">All Spice Levels</option>
            {SPICE_LABELS.map((lbl, idx) => (
              <option key={lbl} value={idx}>
                {lbl}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#087F5B]"
            />
            In stock only
          </label>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort dishes"
            className="rounded-full bg-cream border border-line px-3 py-1.5 text-xs font-bold text-charcoal focus:outline-none"
          >
            <option value="popular">Sort: Bestsellers</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-full bg-sand px-3 py-1.5 text-xs font-bold text-charcoal hover:bg-sand-deep cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-80 rounded-3xl bg-sand animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-line p-12 text-center space-y-3">
          <p className="font-display font-extrabold text-2xl text-charcoal">No matching dishes found</p>
          <p className="text-sm text-slate-warm">Try clearing a filter or searching for another favourite.</p>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-2 rounded-full bg-chilli text-white px-6 py-2.5 text-sm font-bold cursor-pointer"
          >
            Show All Dishes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((dish) => (
            <FoodCard key={dish.id} dish={dish} />
          ))}
        </div>
      )}

      {/* Recently Viewed */}
      {recentItems.length > 0 && (
        <div className="mt-16 pt-10 border-t border-line">
          <h2 className="font-display font-extrabold text-2xl text-charcoal mb-5">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentItems.map((d) => (
              <FoodCard key={d.id} dish={d} compact />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm font-semibold">Loading menu...</div>}>
      <MenuContent />
    </Suspense>
  );
}
