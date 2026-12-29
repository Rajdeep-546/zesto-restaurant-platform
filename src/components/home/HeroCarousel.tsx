"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  Clock,
  Star,
} from "lucide-react";
import { HERO_SLIDES } from "@/lib/seed-data";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/lib/store/cart-store";

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const openQuickView = useCartStore((s) => s.openQuickView);

  const slide = HERO_SLIDES[index];

  const goTo = (nextIdx: number, dir: number) => {
    setDirection(dir);
    setIndex((nextIdx + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  useEffect(() => {
    if (paused) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 5600);
    return () => clearInterval(timer);
  }, [paused]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: relX * 16, y: relY * 12 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <section
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      aria-label="Featured dishes showcase"
      className={cn(
        "relative w-full overflow-hidden transition-colors duration-700 ease-out",
        slide.bgClass,
        slide.textDark ? "text-charcoal" : "text-cream"
      )}
    >
      {/* Subtle grain texture */}
      <div className={cn("pointer-events-none absolute inset-0", slide.textDark ? "bg-grain" : "bg-grain-light")} />

      {/* Organic curved accent blob behind food composition */}
      <motion.div
        key={`blob-${slide.id}`}
        initial={{ scale: 0.78, opacity: 0.4, rotate: -10 }}
        animate={{ scale: 1, opacity: 0.92, rotate: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{ backgroundColor: slide.blobColor }}
        className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-[46%_54%_58%_42%/44%_40%_60%_56%] opacity-90 blur-[0px]"
      />

      {/* Secondary soft decorative circle */}
      <div
        className={cn(
          "pointer-events-none absolute -left-20 -bottom-24 w-72 h-72 rounded-full opacity-20",
          slide.textDark ? "bg-chilli" : "bg-mango"
        )}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-20 lg:min-h-[620px] flex flex-col justify-center">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0.25, x: direction > 0 ? 36 : -36 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center"
        >
            {/* Left Copy Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider shadow-sm"
                style={{ backgroundColor: slide.accentChipBg, color: slide.accentChipText }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {slide.eyebrow}
              </div>

              <h1 className="font-display font-extrabold text-[3.1rem] sm:text-[4.4rem] lg:text-[5.2rem] leading-[0.94] tracking-[-0.04em]">
                <motion.span
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.06, duration: 0.45 }}
                  className="block"
                >
                  {slide.headlineLine1}
                </motion.span>
                <motion.span
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.14, duration: 0.45 }}
                  className={cn(
                    "block",
                    slide.id === "biryani" && "text-chilli",
                    slide.id === "burgers" && "text-chilli-dark",
                    slide.id === "thali" && "text-mango",
                    slide.id === "momos" && "text-mango",
                    slide.id === "chef" && "text-mango"
                  )}
                >
                  {slide.headlineLine2}
                </motion.span>
              </h1>

              <p
                className={cn(
                  "text-base sm:text-lg max-w-lg leading-relaxed font-medium",
                  slide.textDark ? "text-charcoal/80" : "text-cream/85"
                )}
              >
                {slide.subtitle}
              </p>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => openQuickView(slide.ctaHref.replace("/food/", ""))}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-7 h-13 text-base font-extrabold shadow-tactile transition-transform hover:-translate-y-0.5 cursor-pointer",
                    slide.textDark
                      ? "bg-chilli hover:bg-chilli-dark text-white"
                      : "bg-mango hover:bg-mango-deep text-charcoal"
                  )}
                >
                  {slide.ctaLabel}
                  <ArrowRight className="w-4 h-4" strokeWidth={2.6} />
                </button>
                <Link
                  href="/menu"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-6 h-13 text-sm sm:text-base font-bold border-2 transition",
                    slide.textDark
                      ? "border-charcoal text-charcoal hover:bg-charcoal hover:text-cream"
                      : "border-cream/60 text-cream hover:bg-cream hover:text-charcoal"
                  )}
                >
                  {slide.secondaryLabel}
                </Link>
              </div>

              {/* Compact Trust Stats */}
              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs sm:text-sm font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-current text-mango" />
                  {slide.badge}
                </span>
                <span className={cn("opacity-40", slide.textDark ? "text-charcoal" : "text-cream")}>•</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {slide.floatingTag}
                </span>
              </div>
            </div>

            {/* Right Food Composition */}
            <div className="lg:col-span-6 relative flex items-center justify-center">
              <div
                style={{
                  transform: `perspective(1000px) translate3d(${tilt.x}px, ${tilt.y}px, 0) rotateY(${tilt.x * 0.25}deg)`,
                  transition: "transform 0.2s ease-out",
                }}
                className="relative w-full max-w-[440px] sm:max-w-[490px] aspect-square"
              >
                {/* Main Dish Frame */}
                <motion.div
                  initial={{ scale: 0.88, rotate: -3, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-full h-full rounded-[3rem] overflow-hidden border-[6px] border-white shadow-warm-lg bg-sand"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt}
                    className="w-full h-full object-cover"
                  />
                </motion.div>

                {/* Hand-lettered Top Sticker */}
                <div className="animate-float-slow absolute -top-5 -left-3 sm:-left-7 -rotate-6 rounded-2xl bg-white text-charcoal px-4 py-2 shadow-warm border-2 border-charcoal/10">
                  <span className="font-hand text-xl sm:text-2xl font-bold leading-none text-chilli">
                    {slide.stickerTop}
                  </span>
                </div>

                {/* Dynamic Price Badge */}
                <motion.div
                  initial={{ scale: 0.7, rotate: 8 }}
                  animate={{ scale: 1, rotate: 4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="animate-float-reverse absolute -bottom-4 -right-2 sm:-right-6 rounded-3xl bg-charcoal text-cream px-5 py-3 shadow-warm-lg border-2 border-mango"
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-mango">
                    Special Price
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display font-black text-3xl leading-none">
                      {slide.priceLabel}
                    </span>
                    <span className="text-xs line-through text-cream/55 font-semibold">
                      {slide.oldPriceLabel}
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>

        {/* Carousel Controls Bar */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
          {/* Progress Pagination */}
          <div className="flex items-center gap-2">
            {HERO_SLIDES.map((s, idx) => {
              const active = idx === index;
              return (
                <button
                  key={s.id}
                  onClick={() => goTo(idx, idx > index ? 1 : -1)}
                  aria-label={`View slide ${idx + 1}: ${s.eyebrow}`}
                  className={cn(
                    "h-2.5 rounded-full transition-all duration-300 cursor-pointer",
                    active
                      ? slide.textDark
                        ? "w-10 bg-chilli"
                        : "w-10 bg-mango"
                      : slide.textDark
                      ? "w-2.5 bg-charcoal/25 hover:bg-charcoal/50"
                      : "w-2.5 bg-cream/35 hover:bg-cream/65"
                  )}
                />
              );
            })}
            <span
              className={cn(
                "ml-2 text-xs font-bold tabular-nums",
                slide.textDark ? "text-charcoal/70" : "text-cream/75"
              )}
            >
              0{index + 1} / 0{HERO_SLIDES.length}
            </span>
          </div>

          {/* Manual Arrow + Pause Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume carousel" : "Pause carousel"}
              className={cn(
                "h-10 w-10 rounded-full flex items-center justify-center border transition cursor-pointer",
                slide.textDark
                  ? "bg-white/80 border-charcoal/15 text-charcoal hover:bg-white"
                  : "bg-white/15 border-white/25 text-cream hover:bg-white/25"
              )}
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              onClick={() => goTo(index - 1, -1)}
              aria-label="Previous featured dish"
              className={cn(
                "h-10 w-10 rounded-full flex items-center justify-center border transition cursor-pointer",
                slide.textDark
                  ? "bg-white/80 border-charcoal/15 text-charcoal hover:bg-white"
                  : "bg-white/15 border-white/25 text-cream hover:bg-white/25"
              )}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => goTo(index + 1, 1)}
              aria-label="Next featured dish"
              className={cn(
                "h-10 w-10 rounded-full flex items-center justify-center border transition cursor-pointer",
                slide.textDark
                  ? "bg-charcoal text-cream border-charcoal hover:bg-chilli hover:border-chilli"
                  : "bg-mango text-charcoal border-mango hover:brightness-95"
              )}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
