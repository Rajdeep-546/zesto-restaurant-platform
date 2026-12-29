"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bike,
  Phone,
  Navigation,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Radio,
  Wallet,
  Banknote,
  Power,
} from "lucide-react";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn, formatINR, formatISTTime, ORDER_STATUS_META } from "@/lib/utils";

const ISSUE_OPTIONS = [
  "Customer unreachable",
  "Incorrect address",
  "Payment issue",
  "Vehicle issue",
  "Delivery delay",
];

export default function DeliveryPartnerPortal() {
  const { data, connected, refresh } = useZestoData();
  const [partnerId, setPartnerId] = useState("dp_1");
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [issueOrderId, setIssueOrderId] = useState<string | null>(null);
  const [issueType, setIssueType] = useState(ISSUE_OPTIONS[0]);
  const [issueNotes, setIssueNotes] = useState("");

  if (!data) {
    return <div className="min-h-screen bg-charcoal text-cream p-8 text-sm font-bold">Loading Rider Console...</div>;
  }

  const partner = data.deliveryPartners.find((p) => p.id === partnerId) ?? data.deliveryPartners[0];
  const assignedOrders = data.orders.filter(
    (o) =>
      (o.deliveryPartnerId === partner.id || (!o.deliveryPartnerId && o.status === "ready_for_pickup" && o.orderType.includes("delivery"))) &&
      o.status !== "delivered" &&
      o.status !== "cancelled" &&
      o.status !== "rejected"
  );
  const completedToday = data.orders.filter(
    (o) => o.deliveryPartnerId === partner.id && o.status === "delivered"
  );

  const toggleOnline = async () => {
    await fetch("/api/delivery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partnerId: partner.id, isOnline: !partner.isOnline }),
    });
    toast.success(!partner.isOnline ? "You are now ONLINE" : "You are now OFFLINE");
    refresh();
  };

  const toggleLocationShare = async () => {
    await fetch("/api/delivery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partnerId: partner.id, sharingLocation: !partner.sharingLocation }),
    });
    toast.success(!partner.sharingLocation ? "Location sharing enabled for active runs" : "Location sharing stopped");
    refresh();
  };

  const updateOrder = async (orderId: string, body: Record<string, unknown>, msg: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, actorRole: "delivery_partner", actorName: partner.name }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not update order");
      return;
    }
    toast.success(msg);
    refresh();
  };

  return (
    <div className="min-h-screen bg-[#121210] text-cream pb-16">
      {/* Top Rider Bar */}
      <header className="sticky top-0 z-20 bg-[#1B1B19]/95 backdrop-blur-md border-b border-white/10 px-4 py-3.5">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-leaf text-white flex items-center justify-center">
              <Bike className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display font-extrabold text-base leading-none">
                {data.restaurant.brandName} Rider
              </p>
              <p className="text-[10px] text-mango font-bold uppercase tracking-wider mt-0.5 flex items-center gap-1">
                <Radio className="w-3 h-3" /> {connected ? "Live Sync" : "Polling"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/" className="text-[11px] font-bold text-cream/70 hover:text-mango inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Store
            </Link>
            <Link href="/admin" className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-mango">
              Admin
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5">
        {/* Partner Switcher + Online Toggle */}
        <div className="rounded-3xl bg-[#1B1B19] border border-white/10 p-4 space-y-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={partner.avatarUrl} alt={partner.name} className="w-12 h-12 rounded-2xl object-cover border border-white/15" />
            <div className="flex-1 min-w-0">
              <select
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
                aria-label="Switch demo delivery partner"
                className="w-full max-w-[165px] bg-transparent font-display font-extrabold text-base sm:text-lg text-cream focus:outline-none cursor-pointer truncate"
              >
                {data.deliveryPartners.map((p) => (
                  <option key={p.id} value={p.id} className="text-charcoal">
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-cream/60 truncate">{partner.vehicleType} • {partner.vehicleNumber}</p>
            </div>
            <button
              onClick={toggleOnline}
              className={cn(
                "shrink-0 h-11 px-4 rounded-full font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer transition",
                partner.isOnline ? "bg-leaf text-white" : "bg-chilli text-white"
              )}
            >
              <Power className="w-3.5 h-3.5" />
              {partner.isOnline ? "ONLINE" : "OFFLINE"}
            </button>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-white/5 p-3">
              <p className="text-[10px] font-bold uppercase text-cream/60 inline-flex items-center gap-1">
                <Wallet className="w-3 h-3 text-mango" /> Earnings
              </p>
              <p className="font-display font-black text-lg text-mango mt-0.5">
                {formatINR(partner.todayEarningsPaise)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 p-3">
              <p className="text-[10px] font-bold uppercase text-cream/60 inline-flex items-center gap-1">
                <Banknote className="w-3 h-3 text-chilli" /> COD Cash
              </p>
              <p className="font-display font-black text-lg text-cream mt-0.5">
                {formatINR(partner.pendingCashPaise)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 p-3">
              <p className="text-[10px] font-bold uppercase text-cream/60">Completed</p>
              <p className="font-display font-black text-lg text-[#7AE7C4] mt-0.5">
                {partner.completedDeliveries}
              </p>
            </div>
          </div>

          <button
            onClick={toggleLocationShare}
            className={cn(
              "w-full rounded-2xl border py-2.5 px-3 text-xs font-bold flex items-center justify-between cursor-pointer transition",
              partner.sharingLocation
                ? "bg-leaf/20 border-leaf/50 text-[#7AE7C4]"
                : "bg-white/5 border-white/10 text-cream/70"
            )}
          >
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              {partner.sharingLocation ? "Live location consent: ACTIVE" : "Location sharing paused"}
            </span>
            <span className="text-[10px] opacity-75">
              {formatISTTime(partner.lastLocationAt)}
            </span>
          </button>
        </div>

        {/* Active Deliveries */}
        <div className="space-y-4">
          <h2 className="font-display font-extrabold text-xl text-cream flex items-center justify-between">
            <span>Active Runs ({assignedOrders.length})</span>
            <span className="text-[11px] font-semibold text-cream/55">Tap actions one-handed</span>
          </h2>

          {assignedOrders.length === 0 ? (
            <div className="rounded-3xl bg-[#1B1B19] border border-white/10 p-8 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-leaf mx-auto" />
              <p className="font-display font-bold text-lg">All caught up!</p>
              <p className="text-xs text-cream/60">
                Assign a ready order from the Admin portal to watch it appear here live.
              </p>
            </div>
          ) : (
            assignedOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status];
              const addr = order.deliveryAddress;
              const mapQuery = encodeURIComponent(
                addr ? `${addr.houseNo}, ${addr.street}, ${addr.area}` : data.restaurant.address
              );

              return (
                <article key={order.id} className="rounded-3xl bg-[#1B1B19] border border-white/15 p-5 space-y-4 shadow-warm-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-extrabold", meta.badgeBg)}>
                        {meta.label}
                      </span>
                      <h3 className="font-display font-extrabold text-2xl text-cream mt-1.5">
                        #{order.orderNumber}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase text-cream/60">
                        {order.paymentMethod === "cod" ? "COLLECT CASH" : "PAID ONLINE"}
                      </p>
                      <p className={cn("font-display font-black text-xl", order.paymentMethod === "cod" ? "text-mango" : "text-[#7AE7C4]")}>
                        {formatINR(order.totalPaise)}
                      </p>
                    </div>
                  </div>

                  {/* Route Info */}
                  <div className="rounded-2xl bg-white/5 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-mango mt-1 shrink-0" />
                      <div>
                        <p className="font-bold text-mango">PICKUP</p>
                        <p className="text-cream/80">{data.restaurant.brandName} Kitchen — {data.restaurant.address}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-chilli mt-1 shrink-0" />
                      <div>
                        <p className="font-bold text-chilli-bright">DROP TO {order.customerName.toUpperCase()}</p>
                        <p className="text-cream/85">
                          {addr ? `${addr.houseNo}, ${addr.street}, ${addr.area} – ${addr.pincode}` : "Indiranagar Area"}
                        </p>
                        {order.instructions && (
                          <p className="text-mango/90 italic mt-0.5">Note: “{order.instructions}”</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Contact & Google Maps */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="h-11 rounded-2xl bg-white/10 hover:bg-white/20 text-cream text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-4 h-4 text-leaf" /> Call Customer
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                      target="_blank"
                      rel="noreferrer"
                      className="h-11 rounded-2xl bg-white/10 hover:bg-white/20 text-cream text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Navigation className="w-4 h-4 text-mango" /> Open Maps
                    </a>
                  </div>

                  {/* Primary Workflow CTA */}
                  {order.status === "ready_for_pickup" && (
                    <button
                      onClick={() => updateOrder(order.id, { action: "assign_partner", partnerId: partner.id }, `Accepted delivery #${order.orderNumber}`)}
                      className="w-full h-14 rounded-2xl bg-mango text-charcoal font-extrabold text-base cursor-pointer"
                    >
                      Accept Delivery Assignment
                    </button>
                  )}
                  {order.status === "partner_assigned" && (
                    <button
                      onClick={() => updateOrder(order.id, { action: "set_status", status: "picked_up", note: `${partner.name} picked up your hot order.` }, `Picked up #${order.orderNumber}`)}
                      className="w-full h-14 rounded-2xl bg-mango text-charcoal font-extrabold text-base cursor-pointer"
                    >
                      Confirm Food Pickup
                    </button>
                  )}
                  {order.status === "picked_up" && (
                    <button
                      onClick={() => updateOrder(order.id, { action: "set_status", status: "out_for_delivery", note: `${partner.name} is on the way to you.` }, `Out for delivery #${order.orderNumber}`)}
                      className="w-full h-14 rounded-2xl bg-chilli text-white font-extrabold text-base cursor-pointer"
                    >
                      Start Delivery
                    </button>
                  )}
                  {(order.status === "out_for_delivery" || order.status === "delayed") && (
                    <button
                      onClick={() => updateOrder(order.id, { action: "set_status", status: "arriving_soon", note: `${partner.name} has arrived near your doorstep!` }, `Arriving soon #${order.orderNumber}`)}
                      className="w-full h-14 rounded-2xl bg-tangerine text-white font-extrabold text-base cursor-pointer"
                    >
                      Arrived at Customer Location
                    </button>
                  )}

                  {/* OTP Verification Block */}
                  {["out_for_delivery", "arriving_soon", "picked_up"].includes(order.status) && (
                    <div className="rounded-2xl bg-white/5 border border-mango/30 p-3.5 space-y-2.5">
                      <p className="text-[11px] font-bold text-mango uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" /> Verify Customer OTP to Complete
                      </p>
                      <div className="flex gap-2">
                        <input
                          inputMode="numeric"
                          maxLength={4}
                          value={otpInputs[order.id] ?? ""}
                          onChange={(e) => setOtpInputs((prev) => ({ ...prev, [order.id]: e.target.value }))}
                          placeholder={`4-digit OTP (demo: ${order.deliveryOtp})`}
                          className="flex-1 h-12 rounded-xl bg-charcoal border border-white/20 px-3 text-base font-black tracking-widest text-cream focus:outline-none focus:border-mango"
                        />
                        <button
                          onClick={() => updateOrder(order.id, { action: "verify_otp", otp: otpInputs[order.id] ?? "" }, `Order #${order.orderNumber} Delivered!`)}
                          className="h-12 px-5 rounded-xl bg-leaf hover:bg-leaf-dark text-white font-extrabold text-sm cursor-pointer"
                        >
                          Complete
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Report Delivery Issue */}
                  <button
                    onClick={() => setIssueOrderId(issueOrderId === order.id ? null : order.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-cream/60 hover:text-chilli cursor-pointer pt-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Report Delivery Problem
                  </button>

                  {issueOrderId === order.id && (
                    <div className="rounded-2xl bg-chilli/15 border border-chilli/40 p-3.5 space-y-2.5">
                      <select
                        value={issueType}
                        onChange={(e) => setIssueType(e.target.value)}
                        className="w-full h-10 rounded-xl bg-charcoal border border-white/20 px-3 text-xs font-bold text-cream"
                      >
                        {ISSUE_OPTIONS.map((opt) => <option key={opt}>{opt}</option>)}
                      </select>
                      <input
                        value={issueNotes}
                        onChange={(e) => setIssueNotes(e.target.value)}
                        placeholder="Quick note for admin..."
                        className="w-full h-10 rounded-xl bg-charcoal border border-white/20 px-3 text-xs text-cream"
                      />
                      <button
                        onClick={() => {
                          updateOrder(order.id, { action: "report_issue", issueType, note: issueNotes || issueType }, "Admin alerted about delivery issue.");
                          setIssueOrderId(null);
                          setIssueNotes("");
                        }}
                        className="w-full h-10 rounded-xl bg-chilli text-white text-xs font-extrabold cursor-pointer"
                      >
                        Send Alert to Admin
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Completed History */}
        {completedToday.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-cream/60">
              Completed Deliveries ({completedToday.length})
            </h3>
            {completedToday.map((o) => (
              <div key={o.id} className="rounded-2xl bg-[#1B1B19] border border-white/10 p-3.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-cream">#{o.orderNumber} • {o.customerName}</p>
                  <p className="text-cream/55">{formatISTTime(o.updatedAt)}</p>
                </div>
                <span className="rounded-full bg-leaf/20 text-[#7AE7C4] px-2.5 py-1 font-bold">
                  +₹45 Fee
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
