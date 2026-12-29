"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useCartStore } from "@/lib/store/cart-store";

export function FlyingCartLayer() {
  const flyEvents = useCartStore((s) => s.flyEvents);
  const removeFlyEvent = useCartStore((s) => s.removeFlyEvent);

  useEffect(() => {
    if (flyEvents.length === 0) return;
    const latest = flyEvents[flyEvents.length - 1];
    const t = setTimeout(() => removeFlyEvent(latest.id), 750);
    return () => clearTimeout(t);
  }, [flyEvents, removeFlyEvent]);

  const targetX = typeof window !== "undefined" ? Math.max(window.innerWidth - 76, 200) : 900;
  const targetY = 30;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {flyEvents.map((ev) => (
          <motion.div
            key={ev.id}
            initial={{
              x: ev.startX - 24,
              y: ev.startY - 24,
              scale: 1,
              opacity: 1,
              rotate: 0,
            }}
            animate={{
              x: [ev.startX - 24, (ev.startX + targetX) / 2, targetX],
              y: [ev.startY - 24, Math.min(ev.startY, targetY) - 90, targetY],
              scale: [1, 1.15, 0.25],
              opacity: [1, 0.95, 0.2],
              rotate: [0, 18, 45],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="absolute w-12 h-12 rounded-full overflow-hidden border-2 border-mango shadow-warm-lg bg-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ev.imageUrl} alt="" className="w-full h-full object-cover" />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
