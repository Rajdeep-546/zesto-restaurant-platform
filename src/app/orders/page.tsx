"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, RotateCcw, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { useCartStore } from "@/lib/store/cart-store";
import { cn, formatINR, formatISTDateTime, ORDER_STATUS_META } from "@/lib/utils";

export default function OrdersPage() {
  const router = useRouter();
  const { data, loading } = useZestoData();
  const addItem = useCartStore((s) => s.addItem);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");

  const orders = (data?.orders ?? []).filter((o) => {
    if (filter === "active") return !["delivered", "cancelled", "rejected", "refund_completed"].includes(o.status);
    if (filter === "completed") return ["delivered", "cancelled", "rejected", "refund_completed"].includes(o.status);
    return true;
  });

  const handleReorder = (orderId: string) => {
    const ord = data?.orders.find((o) => o.id === orderId);
    if (!ord || !data) return;
    let added = 0;
    for (const oi of ord.items) {
      const dish = data.menu.find((m) => m.id === oi.foodItemId && m.inStock);
      if (dish) {
        addItem(dish, { quantity: oi.quantity });
        added += 1;
      }
    }
    if (added > 0) {
      toast.success("Added previous meal items to cart!");
      router.push("/checkout");
    } else {
      toast.error("Items are currently unavailable.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-charcoal">
            Orders & Live Tracking
          </h1>
          <p className="text-sm text-slate-warm mt-1">
            Tap any order to open real-time kitchen and rider tracking.
          </p>
        </div>
        <div className="inline-flex rounded-full bg-white border border-line p-1 self-start">
          {(["all", "active", "completed"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold capitalize transition cursor-pointer",
                filter === t ? "bg-charcoal text-cream" : "text-slate-warm"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-3xl bg-sand animate-pulse" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl bg-white border border-line p-12 text-center space-y-3">
          <ReceiptText className="w-10 h-10 text-chilli mx-auto" />
          <p className="font-display font-bold text-xl text-charcoal">No orders in this view</p>
          <Link href="/menu" className="inline-flex rounded-full bg-chilli text-white px-6 py-2.5 text-sm font-bold">
            Order Now
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            return (
              <div
                key={order.id}
                className="rounded-3xl bg-white border border-line p-5 shadow-sm hover:shadow-warm transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-extrabold text-lg text-charcoal">
                      #{order.orderNumber}
                    </span>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-extrabold", meta.badgeBg)}>
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-warm font-medium">
                      {formatISTDateTime(order.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-charcoal/85 font-medium">
                    {order.items.map((i) => `${i.quantity}× ${i.foodName}`).join(", ")}
                  </p>
                  <p className="text-xs text-slate-warm">
                    {order.customerName} • {order.slotLabel} •{" "}
                    <strong className="text-charcoal">{formatINR(order.totalPaise)}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleReorder(order.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-sand hover:bg-sand-deep text-charcoal px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reorder
                  </button>
                  <Link
                    href={`/track/${order.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-chilli hover:bg-chilli-dark text-white px-4 py-2 text-xs font-extrabold"
                  >
                    Track Live <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
