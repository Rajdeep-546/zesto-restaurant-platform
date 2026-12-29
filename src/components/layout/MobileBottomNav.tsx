"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, UtensilsCrossed, ReceiptText, Heart, User, ArrowRight, ShoppingBag } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cartEntryUnitPrice, useCartStore } from "@/lib/store/cart-store";
import { cn, formatINR } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/orders", label: "Orders", icon: ReceiptText },
  { href: "/menu?tab=favourites", label: "Favs", icon: Heart },
  { href: "/profile", label: "Account", icon: User },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const setCartDrawerOpen = useCartStore((s) => s.setCartDrawerOpen);

  if (pathname.startsWith("/admin") || pathname.startsWith("/delivery") || pathname.startsWith("/checkout")) {
    return null;
  }

  const totalCount = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + cartEntryUnitPrice(i) * i.quantity, 0);

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none">
      {/* Floating Cart Summary Bar */}
      <AnimatePresence>
        {totalCount > 0 && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className="px-3 pb-2 pointer-events-auto"
          >
            <button
              onClick={() => setCartDrawerOpen(true)}
              className="w-full flex items-center justify-between rounded-2xl bg-charcoal text-cream px-4 py-3 shadow-warm-lg border border-white/10"
            >
              <span className="flex items-center gap-2.5 text-sm font-bold">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-chilli text-white">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <span>
                  {totalCount} {totalCount === 1 ? "item" : "items"} • {formatINR(subtotal)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-mango uppercase tracking-wide">
                View Cart <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="pointer-events-auto bg-white/95 backdrop-blur-md border-t border-line px-2 pt-2 pb-safe flex items-center justify-around shadow-[0_-6px_24px_-14px_rgba(27,27,25,0.2)]"
      >
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname === href;
          return (
            <Link
              key={label}
              href={href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors",
                active ? "text-chilli" : "text-slate-warm"
              )}
            >
              <span
                className={cn(
                  "p-1 rounded-lg transition-colors",
                  active && "bg-chilli-soft"
                )}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span className="text-[10px] font-bold">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
