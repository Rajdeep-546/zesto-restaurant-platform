"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Clock,
  Bike,
  ShoppingBag,
  Flame,
  ChefHat,
  CalendarDays,
  MapPin,
  ChevronDown,
  Tag,
  Star,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Navigation,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { useCartStore } from "@/lib/store/cart-store";
import { cn, formatINR, RESTAURANT_MODE_META } from "@/lib/utils";
import { FAQS, PHOTOS, RESTAURANT_GALLERY } from "@/lib/seed-data";
import { HeroCarousel } from "./HeroCarousel";
import { SignatureScrollShowcase } from "./SignatureScrollShowcase";
import { FoodCard } from "@/components/food/FoodCard";

export function HomeClient() {
  const { data } = useZestoData();
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const openQuickView = useCartStore((s) => s.openQuickView);
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "nonveg">("all");
  const [openFaq, setOpenFaq] = useState<number>(0);

  const rest = data?.restaurant;
  const workload = data?.workload;
  const mode = rest?.statusOverride ?? "open";
  const modeMeta = RESTAURANT_MODE_META[mode];

  const categories = data?.categories ?? [];
  const menu = data?.menu ?? [];
  const coupons = data?.coupons ?? [];
  const reviews = data?.reviews ?? [];

  const popularDishes = menu
    .filter((m) => m.isBestseller)
    .filter((m) => (dietFilter === "all" ? true : dietFilter === "veg" ? m.isVeg : !m.isVeg))
    .slice(0, 8);

  const specials = menu.filter((m) => m.isTodaysSpecial || m.isCombo).slice(0, 4);

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. VIBRANT 5-SLIDE HERO CAROUSEL */}
      <HeroCarousel />

      {/* 2. LIVE RESTAURANT INFORMATION STRIP */}
      <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 -mt-8">
        <div className="rounded-3xl bg-white border border-line shadow-warm p-4 sm:p-5">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 items-center">
            {/* Status */}
            <div className="flex items-center gap-3">
              <div className={cn("h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 border", modeMeta.badgeClass)}>
                <span className={cn("h-3 w-3 rounded-full", modeMeta.dotClass)} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">Status</p>
                <p className="font-display font-extrabold text-sm text-charcoal truncate">{modeMeta.label}</p>
              </div>
            </div>

            {/* Hours */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-mango-soft text-charcoal flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">Hours</p>
                <p className="font-display font-bold text-xs text-charcoal leading-tight">
                  {rest?.openTime ?? "11:00 AM"} – {rest?.closeTime ?? "11:30 PM"}
                </p>
              </div>
            </div>

            {/* Est Delivery */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-leaf-soft text-leaf-dark flex items-center justify-center shrink-0">
                <Bike className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">Delivery</p>
                <p className="font-display font-extrabold text-sm text-charcoal">
                  {rest?.deliveryEnabled ? `~${workload?.estDeliveryMins ?? 28} min` : "Paused"}
                </p>
              </div>
            </div>

            {/* Kitchen Workload */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-tangerine-soft text-tangerine flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">Kitchen</p>
                <p className="font-display font-bold text-xs sm:text-sm text-charcoal leading-tight">
                  {workload?.workloadLabel?.replace(" Load", "")?.replace(" Flow", "") ?? "Smooth"}
                  {typeof workload?.activeOrders === "number" ? ` • ${workload.activeOrders}` : ""}
                </p>
              </div>
            </div>

            {/* Min Order */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-sand text-charcoal flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">Min Order</p>
                <p className="font-display font-extrabold text-sm text-charcoal">
                  {formatINR(rest?.minOrderPaise ?? 14900)}
                </p>
              </div>
            </div>

            {/* Charges / Radius */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-chilli-soft text-chilli flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">Free Above</p>
                <p className="font-display font-extrabold text-sm text-charcoal">
                  {formatINR(rest?.freeDeliveryAbovePaise ?? 49900)}
                </p>
              </div>
            </div>
          </div>

          {rest?.statusNote && (
            <div className="mt-3 pt-3 border-t border-line/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-charcoal/85 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-leaf shrink-0" />
                {rest.statusNote}
              </span>
              <span className="text-slate-warm font-medium">
                Live sync active • {rest.serviceRadiusKm} km delivery zone • Takeaway {rest.pickupEnabled ? "ON" : "OFF"}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 3. MARQUEE RIBBON */}
      <div className="mt-10 bg-chilli text-cream py-3 overflow-hidden -rotate-[0.6deg] shadow-sm">
        <div className="flex whitespace-nowrap animate-marquee gap-10 font-display font-extrabold text-sm sm:text-base tracking-wide uppercase">
          {[...Array(2)].map((_, loop) => (
            <div key={loop} className="flex items-center gap-10 shrink-0">
              <span className="inline-flex items-center gap-2"><Sparkles className="w-4 h-4 text-mango" /> Freshly Cooked Daily</span>
              <span className="inline-flex items-center gap-2"><Bike className="w-4 h-4 text-mango" /> Free Delivery Above ₹499</span>
              <span className="inline-flex items-center gap-2"><Flame className="w-4 h-4 text-mango" /> Real Hyderabadi Dum Biryani</span>
              <span className="inline-flex items-center gap-2"><CalendarDays className="w-4 h-4 text-mango" /> Smart Time Slots & Table Booking</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-mango" /> OTP Verified Doorstep Drop</span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. FOOD CATEGORIES (HORIZONTAL EDITORIAL STRIP) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-6">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <p className="font-hand text-2xl font-bold text-chilli leading-none mb-1">
              Craving something specific?
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-charcoal">
              Explore Categories
            </h2>
          </div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-chilli hover:text-chilli-dark whitespace-nowrap"
          >
            View All Menu <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-3 snap-x">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/menu?category=${cat.slug}`}
              className="group shrink-0 w-[124px] sm:w-[140px] snap-start flex flex-col items-center text-center"
            >
              <div
                style={{ backgroundColor: cat.tintHex }}
                className="relative w-[112px] h-[112px] sm:w-[128px] sm:h-[128px] rounded-[2rem] p-2.5 border border-line transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-2 shadow-sm group-hover:shadow-warm"
              >
                <div className="w-full h-full rounded-[1.5rem] overflow-hidden bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
              </div>
              <span className="mt-2.5 font-display font-bold text-sm text-charcoal group-hover:text-chilli transition-colors">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. POPULAR DISHES / BEST SELLERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-mango-soft text-charcoal px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-2">
              <Star className="w-3.5 h-3.5 fill-mango-deep text-mango-deep" /> Neighbourhood Favourites
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-charcoal">
              Popular Right Now
            </h2>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-line p-1 self-start">
            {(
              [
                { id: "all", label: "All Dishes" },
                { id: "veg", label: "Pure Veg" },
                { id: "nonveg", label: "Non-Veg" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setDietFilter(opt.id)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer",
                  dietFilter === opt.id
                    ? opt.id === "veg"
                      ? "bg-leaf text-white"
                      : opt.id === "nonveg"
                      ? "bg-chilli text-white"
                      : "bg-charcoal text-cream"
                    : "text-slate-warm hover:text-charcoal"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {popularDishes.map((dish) => (
            <FoodCard key={dish.id} dish={dish} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 rounded-full bg-charcoal hover:bg-chilli text-cream px-8 h-12 text-sm font-extrabold shadow-tactile transition-colors"
          >
            Explore All {menu.length} Dishes <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 6. EXCLUSIVE OFFERS BAND */}
      <section id="offers" className="bg-sand border-y border-line py-16 bg-grain">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-hand text-2xl font-bold text-leaf-dark leading-none mb-1">
                Tap to apply directly to your bag
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-charcoal">
                Exclusive Offers
              </h2>
            </div>
            <Tag className="w-7 h-7 text-chilli hidden sm:block" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {coupons.map((cpn) => {
              const isDark = cpn.accentHex === "#E83525" || cpn.accentHex === "#087F5B";
              return (
                <motion.button
                  key={cpn.id}
                  whileHover={{ y: -4 }}
                  onClick={() => {
                    setCouponCode(cpn.code);
                    toast.success(`Coupon ${cpn.code} applied to your cart!`);
                  }}
                  style={{ backgroundColor: cpn.accentHex }}
                  className={cn(
                    "relative text-left rounded-3xl p-6 overflow-hidden shadow-warm cursor-pointer border-2 border-charcoal/10",
                    isDark ? "text-cream" : "text-charcoal"
                  )}
                >
                  <div className="pointer-events-none absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-white/15" />
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider", isDark ? "bg-white/20 text-white" : "bg-charcoal text-mango")}>
                    Code: {cpn.code}
                  </span>
                  <h3 className="font-display font-extrabold text-2xl sm:text-3xl mt-4">
                    {cpn.title}
                  </h3>
                  <p className={cn("text-sm mt-1.5 leading-relaxed", isDark ? "text-cream/85" : "text-charcoal/80")}>
                    {cpn.description}
                  </p>
                  <p className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider underline underline-offset-4">
                    Tap to Apply <ArrowRight className="w-3.5 h-3.5" />
                  </p>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. TODAY'S SPECIAL & COMBOS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-chilli-soft text-chilli-dark px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-2">
              <ChefHat className="w-3.5 h-3.5" /> Chef&apos;s Specials & Combos
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-charcoal">
              Today&apos;s Handpicked Meals
            </h2>
          </div>
          <Link href="/menu?category=indian-meals" className="text-sm font-bold text-leaf-dark hover:underline">
            See All Thalis & Combos →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {specials.map((dish) => (
            <FoodCard key={dish.id} dish={dish} compact />
          ))}
        </div>
      </section>

      {/* 8. SIGNATURE GSAP SCROLL-TRIGGERED DISH STORY */}
      <SignatureScrollShowcase />

      {/* 9. HOW ORDERING WORKS + RESTAURANT STORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-hand text-2xl font-bold text-chilli leading-none">
              Crafted fresh, never rushed
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.02] tracking-tight text-charcoal">
              From Our Flame Kitchen Straight to You
            </h2>
            <p className="text-slate-warm text-base leading-relaxed">
              ZESTO started as a single neighbourhood kitchen obsessed with honest spices, fresh local produce, and dependable delivery without third-party markups. Our own riders carry every handi hot inside insulated bags.
            </p>

            <div className="space-y-3 pt-2">
              {[
                { step: "1", title: "Pick & Customize", desc: "Choose portion sizes, add-ons, spice notes, or schedule a 30-min slot." },
                { step: "2", title: "Watch the Kitchen Live", desc: "Track confirmation, cooking progress, and rider assignment in real time." },
                { step: "3", title: "OTP Verified Drop", desc: "Share your 4-digit tracking code at the door for safe, piping-hot handover." },
              ].map((s) => (
                <div key={s.step} className="flex items-start gap-3.5 rounded-2xl bg-white border border-line p-3.5">
                  <span className="w-9 h-9 rounded-xl bg-mango text-charcoal font-display font-black text-base flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-sm text-charcoal">{s.title}</h3>
                    <p className="text-xs text-slate-warm mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="rounded-3xl overflow-hidden border border-line shadow-warm aspect-[4/5] bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.chef1} alt="Flame wok cooking" className="w-full h-full object-cover" />
              </div>
              <div className="rounded-3xl bg-mango p-5 text-charcoal">
                <p className="font-display font-black text-4xl leading-none">28m</p>
                <p className="text-xs font-bold uppercase tracking-wider mt-1">Average Doorstep Drop</p>
              </div>
            </div>
            <div className="space-y-4 pt-8">
              <div className="rounded-3xl bg-leaf p-5 text-cream">
                <p className="font-display font-black text-4xl leading-none">4.8★</p>
                <p className="text-xs font-bold uppercase tracking-wider mt-1">Local Diner Rating</p>
              </div>
              <div className="rounded-3xl overflow-hidden border border-line shadow-warm aspect-[4/5] bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.interior1} alt="ZESTO dining ambiance" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. TABLE RESERVATION CALLOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="relative rounded-[2.5rem] bg-leaf text-cream overflow-hidden p-8 sm:p-12 lg:p-16 shadow-warm-lg">
          <div className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-mango/25" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mango text-charcoal px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider">
                <CalendarDays className="w-3.5 h-3.5" /> Dine-In Experience
              </span>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.02] tracking-tight">
                Reserve Your Favourite Table Tonight
              </h2>
              <p className="text-cream/85 text-base max-w-xl leading-relaxed">
                Choose from our cozy Indoor AC booths, Courtyard Garden seating, or spacious Family Lounge with instant live availability & booking confirmation.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/reservation"
                  className="inline-flex items-center gap-2 rounded-full bg-mango hover:bg-mango-deep text-charcoal px-7 h-12 text-sm font-extrabold shadow-tactile transition"
                >
                  Book a Table Now <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => openQuickView("special-veg-thali")}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-cream/50 text-cream hover:bg-cream hover:text-leaf-dark px-6 h-12 text-sm font-bold transition cursor-pointer"
                >
                  <UtensilsCrossed className="w-4 h-4" /> Preview Thali
                </button>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border-4 border-cream/90 shadow-warm-lg aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.interior2} alt="Warm restaurant dining seating" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. PHOTO GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center max-w-xl mx-auto mb-8">
          <p className="font-hand text-2xl font-bold text-chilli leading-none">
            Inside ZESTO Kitchen
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-charcoal mt-1">
            Warm Lights & Live Flames
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {RESTAURANT_GALLERY.map((g) => (
            <div
              key={g.id}
              className="group relative rounded-3xl overflow-hidden border border-line aspect-[4/3] bg-sand"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={g.imageUrl}
                alt={g.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-cream">
                <span className="font-display font-bold text-sm">{g.title}</span>
                <span className="rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold">
                  {g.tag}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 12. VERIFIED REVIEWS */}
      <section className="bg-sand/80 border-y border-line py-16 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft text-leaf-dark px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" /> Local Feedback (Demo Seed)
              </span>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-charcoal">
                What Our Regulars Say
              </h2>
            </div>
            <Link href="/orders" className="text-sm font-bold text-chilli hover:underline">
              Rate a Completed Order →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {reviews.slice(0, 4).map((rev) => (
              <article
                key={rev.id}
                className="rounded-3xl bg-white border border-line p-5 flex flex-col justify-between shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={cn(
                            "w-4 h-4",
                            n <= rev.rating ? "fill-mango text-mango" : "text-line"
                          )}
                        />
                      ))}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="text-[10px] font-bold text-leaf-dark bg-leaf-soft px-2 py-0.5 rounded-full">
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-charcoal/85 leading-relaxed">“{rev.comment}”</p>
                </div>
                <div className="mt-4 pt-3 border-t border-line/70 flex items-center justify-between text-xs">
                  <span className="font-display font-bold text-charcoal">{rev.authorName}</span>
                  {rev.foodName && (
                    <span className="text-slate-warm font-medium truncate max-w-[120px]">
                      {rev.foodName}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 13. LOCATION & FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* FAQ Accordion */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="font-hand text-2xl font-bold text-chilli leading-none">
                Got questions?
              </p>
              <h2 className="font-display font-extrabold text-3xl text-charcoal mt-1">
                Frequently Asked
              </h2>
            </div>
            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl bg-white border border-line overflow-hidden"
                  >
                    <button
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                    >
                      <span className="font-display font-bold text-sm sm:text-base text-charcoal">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={cn(
                          "w-5 h-5 text-chilli shrink-0 transition-transform",
                          open && "rotate-180"
                        )}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-sm text-slate-warm leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Visit Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[2rem] bg-white border border-line p-6 shadow-warm space-y-5 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-chilli-soft text-chilli-dark px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                  <MapPin className="w-3.5 h-3.5" /> Find Us
                </span>
                <h3 className="font-display font-extrabold text-2xl text-charcoal">
                  {rest?.brandName ?? "ZESTO"} Kitchen & Dining
                </h3>
                <p className="text-sm text-slate-warm leading-relaxed">
                  {rest?.address ?? "14, MG Road Food Square, Near Central Park"},{" "}
                  {rest?.city ?? "Indiranagar, Bengaluru"} – {rest?.pincode ?? "560038"}
                </p>
                <div className="rounded-2xl bg-sand border border-line p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-warm">
                      Service Radius
                    </p>
                    <p className="font-display font-extrabold text-lg text-charcoal">
                      {rest?.serviceRadiusKm ?? 8} km local fleet
                    </p>
                  </div>
                  <span className="h-12 w-12 rounded-2xl bg-mango text-charcoal flex items-center justify-center">
                    <Navigation className="w-5 h-5" />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href="https://maps.google.com/?q=Indiranagar+Bengaluru"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-charcoal text-cream h-11 text-xs font-bold hover:bg-chilli transition"
                >
                  <Navigation className="w-3.5 h-3.5" /> Directions
                </a>
                <Link
                  href="/reservation"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-mango text-charcoal h-11 text-xs font-extrabold hover:brightness-95 transition"
                >
                  Book Table
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
