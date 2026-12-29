"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Flame, Sparkles, Clock, Award } from "lucide-react";
import { PHOTOS } from "@/lib/seed-data";
import { useCartStore } from "@/lib/store/cart-store";

gsap.registerPlugin(ScrollTrigger);

const STORY_STEPS = [
  {
    number: "01",
    title: "Aged Basmati & Saffron Milk",
    desc: "Long-grain Dehradun basmati soaked gently and kissed with Kashmiri saffron strands steeped in warm milk.",
    icon: Sparkles,
    color: "bg-mango text-charcoal",
  },
  {
    number: "02",
    title: "Overnight Spiced Marinade",
    desc: "Tender chicken rested 12 hours in hung curd, roasted cumin, green cardamom, crisp birista & crushed mint.",
    icon: Flame,
    color: "bg-chilli text-white",
  },
  {
    number: "03",
    title: "Sealed Brass Handi Dum",
    desc: "Slow-steamed under a golden crust so every aromatic puff opens fresh right at your dining table.",
    icon: Award,
    color: "bg-leaf text-white",
  },
];

export function SignatureScrollShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const dishRef = useRef<HTMLDivElement>(null);
  const openQuickView = useCartStore((s) => s.openQuickView);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches || !sectionRef.current || !dishRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        dishRef.current,
        { rotate: -10, scale: 0.92, y: 24 },
        {
          rotate: 8,
          scale: 1.04,
          y: -18,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            end: "bottom 25%",
            scrub: 0.9,
          },
        }
      );

      gsap.from(".zesto-craft-step", {
        y: 36,
        opacity: 0,
        duration: 0.7,
        stagger: 0.14,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 68%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative bg-charcoal text-cream py-20 sm:py-28 overflow-hidden bg-grain-light"
    >
      {/* Background vibrant radial glow accent */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-chilli/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-mango/15 blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Sticky/Parallax Dish Stage */}
          <div className="lg:col-span-6 flex justify-center">
            <div ref={dishRef} className="relative w-full max-w-[420px] aspect-square">
              <div className="absolute -inset-4 rounded-full border-2 border-dashed border-mango/35" />
              <div className="relative w-full h-full rounded-full overflow-hidden border-[8px] border-cream/95 shadow-warm-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PHOTOS.biryani4}
                  alt="Signature clay pot dum biryani"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute top-6 -left-3 rounded-2xl bg-mango text-charcoal px-4 py-2 shadow-warm rotate-[-6deg]">
                <p className="font-hand text-xl font-bold leading-none">Slow-cooked magic</p>
              </div>
              <div className="absolute bottom-6 -right-3 rounded-2xl bg-chilli text-white px-4 py-2.5 shadow-warm">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-85">Tonight&apos;s Special</p>
                <p className="font-display font-black text-2xl leading-none">₹199</p>
              </div>
            </div>
          </div>

          {/* Right Progressive Craft Story */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-bold text-mango uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5" /> Signature Craft
              </span>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.02] tracking-tight">
                Inside the <span className="text-mango">Handi Dum</span> Biryani
              </h2>
              <p className="text-cream/75 text-base max-w-lg leading-relaxed">
                No shortcuts, no artificial food colour. Every batch is layered fresh twice a day in small brass pots.
              </p>
            </div>

            <div className="space-y-4">
              {STORY_STEPS.map(({ number, title, desc, icon: Icon, color }) => (
                <div
                  key={number}
                  className="zesto-craft-step flex items-start gap-4 rounded-3xl bg-white/[0.06] border border-white/10 p-4 sm:p-5 backdrop-blur-sm"
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-extrabold text-mango tracking-widest uppercase">
                      Step {number}
                    </p>
                    <h3 className="font-display font-bold text-lg text-cream mt-0.5">{title}</h3>
                    <p className="text-sm text-cream/70 mt-1 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                onClick={() => openQuickView("royal-chicken-dum-biryani")}
                className="inline-flex items-center gap-2 rounded-full bg-chilli hover:bg-chilli-bright text-white px-7 h-12 text-sm font-extrabold shadow-tactile cursor-pointer transition"
              >
                Customize & Order ₹199 <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-cream/65">
                Served hot with burhani raita & mirchi salan
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
