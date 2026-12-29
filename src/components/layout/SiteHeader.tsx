"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ShoppingBag,
  MapPin,
  User,
  ChevronDown,
  UtensilsCrossed,
  ShieldCheck,
  Bike,
  Menu,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useCartStore } from "@/lib/store/cart-store";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn, RESTAURANT_MODE_META } from "@/lib/utils";

const AREAS = [
  "Indiranagar, Bengaluru",
  "Domlur Layout, Bengaluru",
  "Koramangala 4th Block",
  "HAL 2nd Stage",
  "Ulsoor Lake Road",
];

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/#offers", label: "Offers" },
  { href: "/reservation", label: "Book a Table" },
  { href: "/orders", label: "Track Order" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [areaOpen, setAreaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [badgeBounce, setBadgeBounce] = useState(false);

  const items = useCartStore((s) => s.items);
  const deliveryArea = useCartStore((s) => s.deliveryArea);
  const setDeliveryArea = useCartStore((s) => s.setDeliveryArea);
  const setCartDrawerOpen = useCartStore((s) => s.setCartDrawerOpen);

  const { data } = useZestoData();
  const brand = data?.restaurant.brandName ?? "ZESTO";
  const mode = data?.restaurant.statusOverride ?? "open";
  const modeMeta = RESTAURANT_MODE_META[mode];

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (totalCount === 0) return;
    setBadgeBounce(true);
    const t = setTimeout(() => setBadgeBounce(false), 360);
    return () => clearTimeout(t);
  }, [totalCount]);

  // Hide customer header on dedicated admin/delivery workspaces
  if (pathname.startsWith("/admin") || pathname.startsWith("/delivery")) {
    return null;
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled
          ? "bg-cream/95 backdrop-blur-md border-b border-line py-2.5 shadow-[0_6px_24px_-12px_rgba(27,27,25,0.12)]"
          : "bg-cream/85 backdrop-blur-sm py-3.5"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Brand + Area + Live Status */}
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-chilli text-cream font-display font-black text-xl shadow-tactile-sm transition-transform group-hover:-rotate-6">
              Z
              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-mango border-2 border-cream" />
            </span>
            <span className="font-display font-extrabold text-xl tracking-tight text-charcoal">
              {brand}
            </span>
          </Link>

          {/* Delivery Area Picker */}
          <div className="relative hidden 2xl:block">
            <button
              onClick={() => setAreaOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full bg-white border border-line px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-charcoal/30 transition max-w-[185px]"
            >
              <MapPin className="w-3.5 h-3.5 text-chilli shrink-0" />
              <span className="truncate">{deliveryArea}</span>
              <ChevronDown className="w-3 h-3 text-slate-warm shrink-0" />
            </button>
            <AnimatePresence>
              {areaOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 mt-2 w-64 rounded-2xl bg-white border border-line shadow-warm-lg p-2 z-50"
                >
                  <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-warm">
                    Delivery Service Areas
                  </p>
                  {AREAS.map((area) => (
                    <button
                      key={area}
                      onClick={() => {
                        setDeliveryArea(area);
                        setAreaOpen(false);
                      }}
                      className={cn(
                        "w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition",
                        deliveryArea === area
                          ? "bg-mango-soft text-charcoal"
                          : "hover:bg-sand text-charcoal/85"
                      )}
                    >
                      <span>{area}</span>
                      {deliveryArea === area && (
                        <span className="h-2 w-2 rounded-full bg-leaf" />
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Live Status Chip */}
          <span
            className={cn(
              "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0",
              modeMeta.badgeClass
            )}
          >
            <span className="relative flex h-2 w-2">
              {mode === "open" && (
                <span className={cn("animate-pulse-ring absolute inline-flex h-full w-full rounded-full opacity-75", modeMeta.dotClass)} />
              )}
              <span className={cn("relative inline-flex rounded-full h-2 w-2", modeMeta.dotClass)} />
            </span>
            {modeMeta.label}
          </span>
        </div>

        {/* Center Nav (Desktop) */}
        <nav className="hidden md:flex items-center gap-0.5 shrink-0 rounded-full bg-white/95 border border-line p-1 shadow-[0_2px_10px_-6px_rgba(27,27,25,0.12)]">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href.split("#")[0]) && link.href !== "/#offers";
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap",
                  active
                    ? "bg-charcoal text-cream"
                    : "text-charcoal/80 hover:text-charcoal hover:bg-sand"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Demo Portal Switcher + Profile + Cart */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Portal Switcher for Client Demos */}
          <div className="hidden xl:flex items-center gap-1 rounded-full bg-sand p-1 border border-line">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-charcoal hover:bg-white transition"
              title="Open Admin Management Portal"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-chilli" />
              Admin
            </Link>
            <Link
              href="/delivery"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-charcoal hover:bg-white transition"
              title="Open Delivery Partner App"
            >
              <Bike className="w-3.5 h-3.5 text-leaf" />
              Rider
            </Link>
          </div>

          <Link
            href="/profile"
            aria-label="Customer profile"
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-white border border-line text-charcoal hover:bg-sand transition"
          >
            <User className="w-4 h-4" />
          </Link>

          <button
            id="header-cart-button"
            onClick={() => setCartDrawerOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-full bg-chilli hover:bg-chilli-dark text-white px-4 h-10 text-sm font-bold shadow-tactile-sm transition-colors cursor-pointer"
          >
            <motion.span
              animate={badgeBounce ? { scale: [1, 1.32, 0.92, 1] } : { scale: 1 }}
              transition={{ duration: 0.35 }}
              className="flex items-center"
            >
              <ShoppingBag className="w-4 h-4" />
            </motion.span>
            <span className="hidden sm:inline">Cart</span>
            <motion.span
              key={totalCount}
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-mango text-charcoal text-[11px] font-extrabold"
            >
              {totalCount}
            </motion.span>
          </button>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden h-10 w-10 flex items-center justify-center rounded-full bg-white border border-line text-charcoal"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation + Portal Switcher */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden overflow-hidden border-t border-line bg-cream mt-2"
          >
            <div className="px-4 py-4 space-y-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-bold text-charcoal bg-white border border-line"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold bg-charcoal text-mango"
                >
                  <ShieldCheck className="w-4 h-4" /> Admin Portal
                </Link>
                <Link
                  href="/delivery"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold bg-leaf text-white"
                >
                  <Bike className="w-4 h-4" /> Rider App
                </Link>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-slate-warm font-medium px-1">
                <span className="inline-flex items-center gap-1">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-chilli" /> {modeMeta.label}
                </span>
                <span>{data?.restaurant.openTime} – {data?.restaurant.closeTime}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
