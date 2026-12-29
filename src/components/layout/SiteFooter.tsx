"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Mail, MapPin, Clock, Globe, MessageCircle, Share2, ShieldCheck, Bike } from "lucide-react";
import { useZestoData } from "@/lib/hooks/use-zesto-data";

export function SiteFooter() {
  const pathname = usePathname();
  const { data } = useZestoData();
  const rest = data?.restaurant;

  if (pathname.startsWith("/admin") || pathname.startsWith("/delivery")) {
    return null;
  }

  return (
    <footer className="bg-charcoal text-cream pt-16 pb-28 md:pb-12 relative overflow-hidden bg-grain-light">
      {/* Subtle decorative curve accent */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-chilli text-cream font-display font-black text-2xl">
                Z
              </span>
              <div>
                <p className="font-display font-extrabold text-2xl leading-none tracking-tight">
                  {rest?.brandName ?? "ZESTO"}
                </p>
                <p className="text-xs text-mango font-semibold mt-0.5">
                  {rest?.tagline ?? "Good Food. Great Mood."}
                </p>
              </div>
            </div>
            <p className="text-sm text-cream/70 max-w-sm leading-relaxed">
              Freshly prepared Indian flavours, gourmet comfort bites, and in-house rapid local delivery — crafted to order from our open flame kitchen.
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              {[
                { Icon: Globe, label: "Website" },
                { Icon: MessageCircle, label: "WhatsApp" },
                { Icon: Share2, label: "Share" },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#top"
                  aria-label={label}
                  className="h-10 w-10 rounded-full bg-white/10 hover:bg-chilli text-cream flex items-center justify-center transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-mango">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-cream/75">
              <li><Link href="/menu" className="hover:text-white transition">Full Food Menu</Link></li>
              <li><Link href="/reservation" className="hover:text-white transition">Book a Table</Link></li>
              <li><Link href="/orders" className="hover:text-white transition">Track Order</Link></li>
              <li><Link href="/profile" className="hover:text-white transition">My Account</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-mango">
              Live Portals
            </h3>
            <ul className="space-y-2 text-sm text-cream/75">
              <li>
                <Link href="/admin" className="inline-flex items-center gap-1.5 hover:text-mango transition">
                  <ShieldCheck className="w-4 h-4 text-chilli" /> Admin Dashboard
                </Link>
              </li>
              <li>
                <Link href="/delivery" className="inline-flex items-center gap-1.5 hover:text-mango transition">
                  <Bike className="w-4 h-4 text-leaf" /> Delivery Partner
                </Link>
              </li>
            </ul>
            <p className="text-[11px] text-cream/50 pt-1">
              Connected via live SSE sync for real-time client demos.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-mango">
              Visit & Hours
            </h3>
            <div className="space-y-2.5 text-sm text-cream/75">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0 mt-0.5" />
                <span>{rest?.address ?? "14, MG Road Food Square"}, {rest?.city ?? "Indiranagar, Bengaluru"}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-mango shrink-0" />
                <span>Daily: {rest?.openTime ?? "11:00 AM"} – {rest?.closeTime ?? "11:30 PM"}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-leaf shrink-0" />
                <span>{rest?.phone ?? "+91 98765 43210"}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-tangerine shrink-0" />
                <span>{rest?.email ?? "hello@zestokitchen.in"}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream/55">
          <p>© {new Date().getFullYear()} {rest?.brandName ?? "ZESTO"} Kitchen. Built for local flavour.</p>
          <p className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-mango/90 font-semibold">
            Demo Sandbox Mode — Razorpay / UPI / GPS simulate safely without real charges
          </p>
        </div>
      </div>

      {/* Oversized faint brand watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none font-display font-black text-[18vw] leading-none text-white/[0.03] text-center -mb-8 tracking-tighter"
      >
        {rest?.brandName ?? "ZESTO"}
      </div>
    </footer>
  );
}
