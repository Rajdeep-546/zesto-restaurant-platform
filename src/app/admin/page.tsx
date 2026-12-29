"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  KanbanSquare,
  UtensilsCrossed,
  Settings2,
  CalendarClock,
  Bike,
  FileDown,
  RotateCcw,
  ExternalLink,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  ChefHat,
  ArrowLeft,
  ShieldCheck,
  Radio,
  IndianRupee,
  TrendingUp,
  Clock,
  Users,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { toast } from "sonner";
import { useZestoData } from "@/lib/hooks/use-zesto-data";
import { cn, formatINR, formatISTTime, ORDER_STATUS_META, RESTAURANT_MODE_META } from "@/lib/utils";
import type { Order, OrderStatus, RestaurantMode } from "@/lib/types";
import { VegBadge } from "@/components/ui/FoodBadges";

type AdminTab = "overview" | "orders" | "menu" | "controls" | "slots" | "team";

const KANBAN_COLS: { id: string; title: string; statuses: OrderStatus[]; accent: string }[] = [
  { id: "new", title: "New Orders", statuses: ["placed"], accent: "border-t-chilli" },
  { id: "accepted", title: "Accepted", statuses: ["confirmed"], accent: "border-t-tangerine" },
  { id: "preparing", title: "Preparing", statuses: ["preparing"], accent: "border-t-mango-deep" },
  { id: "ready", title: "Ready", statuses: ["ready_for_pickup", "partner_assigned"], accent: "border-t-leaf" },
  { id: "out", title: "Out for Delivery", statuses: ["picked_up", "out_for_delivery", "arriving_soon", "delayed"], accent: "border-t-charcoal" },
  { id: "done", title: "Completed", statuses: ["delivered"], accent: "border-t-leaf-dark" },
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // audio blocked
  }
}

export default function AdminPortalPage() {
  const { data, connected, refresh } = useZestoData();
  const [tab, setTab] = useState<AdminTab>("orders");
  const [soundOn, setSoundOn] = useState(true);
  const [brandInput, setBrandInput] = useState("");
  const [statusNoteInput, setStatusNoteInput] = useState("");
  const [newDishName, setNewDishName] = useState("");
  const [newDishPrice, setNewDishPrice] = useState("199");
  const [newDishVeg, setNewDishVeg] = useState(true);
  const [newDishCat, setNewDishCat] = useState("cat_biryani");
  const [menuSearch, setMenuSearch] = useState("");
  const prevOrderCount = useRef<number | null>(null);

  useEffect(() => {
    if (!data) return;
    if (!brandInput) setBrandInput(data.restaurant.brandName);
    if (!statusNoteInput) setStatusNoteInput(data.restaurant.statusNote);
    if (prevOrderCount.current !== null && data.orders.length > prevOrderCount.current) {
      if (soundOn) playChime();
      toast.success("New incoming order received!", { description: data.orders[0]?.orderNumber });
    }
    prevOrderCount.current = data.orders.length;
  }, [data, soundOn, brandInput, statusNoteInput]);

  const metrics = useMemo(() => {
    const orders = data?.orders ?? [];
    const valid = orders.filter((o) => !["cancelled", "rejected"].includes(o.status));
    const revenue = valid.reduce((s, o) => s + o.totalPaise, 0);
    return {
      revenue,
      total: orders.length,
      pending: orders.filter((o) => o.status === "placed").length,
      preparing: orders.filter((o) => o.status === "preparing").length,
      completed: orders.filter((o) => o.status === "delivered").length,
      cancelled: orders.filter((o) => ["cancelled", "rejected"].includes(o.status)).length,
      onlineRiders: (data?.deliveryPartners ?? []).filter((p) => p.isOnline).length,
      pendingRes: (data?.reservations ?? []).filter((r) => r.status === "pending" || r.status === "confirmed").length,
    };
  }, [data]);

  const chartData = useMemo(() => {
    const byCat: Record<string, number> = {};
    for (const o of data?.orders ?? []) {
      if (["cancelled", "rejected"].includes(o.status)) continue;
      for (const item of o.items) {
        const key = item.foodName.split(" ").slice(0, 2).join(" ");
        byCat[key] = (byCat[key] ?? 0) + Math.round(item.lineTotalPaise / 100);
      }
    }
    return Object.entries(byCat)
      .slice(0, 6)
      .map(([name, revenue]) => ({ name, revenue }));
  }, [data]);

  const orderAction = async (orderId: string, body: Record<string, unknown>, okMsg: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, actorRole: "manager", actorName: "Kitchen Admin" }),
    });
    if (res.ok) {
      toast.success(okMsg);
      refresh();
    } else {
      toast.error("Action failed.");
    }
  };

  const updateRestaurant = async (patch: Record<string, unknown>, msg = "Settings updated live!") => {
    const res = await fetch("/api/restaurant", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      toast.success(msg);
      refresh();
    }
  };

  const toggleStock = async (id: string, inStock: boolean) => {
    await fetch("/api/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, inStock }),
    });
    toast.success(inStock ? "Marked In Stock" : "Marked Out of Stock");
    refresh();
  };

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) return;
    const res = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newDishName,
        pricePaise: Math.round(Number(newDishPrice) * 100),
        isVeg: newDishVeg,
        categoryId: newDishCat,
        inStock: true,
      }),
    });
    if (res.ok) {
      setNewDishName("");
      toast.success("Dish added to live menu!");
      refresh();
    }
  };

  const handleDeleteDish = async (id: string) => {
    await fetch(`/api/menu?id=${id}`, { method: "DELETE" });
    toast("Dish removed");
    refresh();
  };

  const exportCsv = () => {
    const rows = [
      ["OrderNumber", "Customer", "Type", "Status", "Payment", "TotalINR", "CreatedAt"],
      ...(data?.orders ?? []).map((o) => [
        o.orderNumber,
        `"${o.customerName}"`,
        o.orderType,
        o.status,
        o.paymentMethod,
        (o.totalPaise / 100).toFixed(2),
        o.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zesto-orders-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported CSV report");
  };

  const handleResetDemo = async () => {
    await fetch("/api/reset", { method: "POST" });
    toast.success("Demo dataset restored!");
    refresh();
  };

  if (!data) {
    return <div className="min-h-screen bg-cream p-10 text-sm font-bold">Loading Admin Portal...</div>;
  }

  const modeMeta = RESTAURANT_MODE_META[data.restaurant.statusOverride];
  const filteredMenu = data.menu.filter((m) =>
    m.name.toLowerCase().includes(menuSearch.trim().toLowerCase())
  );

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "orders", label: "Live Orders", icon: KanbanSquare, badge: metrics.pending },
    { id: "menu", label: "Menu Manager", icon: UtensilsCrossed },
    { id: "controls", label: "Kitchen & Brand", icon: Settings2 },
    { id: "slots", label: "Slots & Tables", icon: CalendarClock },
    { id: "team", label: "Riders & Logs", icon: Bike },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-cream text-charcoal">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-charcoal text-cream shrink-0 flex flex-col justify-between p-4 lg:p-5">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-xl bg-chilli text-cream font-display font-black text-xl flex items-center justify-center">
                Z
              </span>
              <div>
                <p className="font-display font-extrabold text-lg leading-none">{data.restaurant.brandName}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-mango mt-0.5">
                  Admin Console
                </p>
              </div>
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-mango">
              <ShieldCheck className="w-3 h-3" /> Demo
            </span>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            {navItems.map(({ id, label, icon: Icon, badge }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn(
                  "shrink-0 flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-bold transition cursor-pointer",
                  tab === id ? "bg-mango text-charcoal" : "text-cream/75 hover:bg-white/10 hover:text-cream"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </span>
                {typeof badge === "number" && badge > 0 && (
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-black", tab === id ? "bg-chilli text-white" : "bg-chilli text-white")}>
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block space-y-2.5 pt-6 border-t border-white/10">
          <Link href="/" className="flex items-center gap-2 text-xs font-bold text-cream/75 hover:text-mango transition">
            <ArrowLeft className="w-3.5 h-3.5" /> Customer Storefront
          </Link>
          <Link href="/delivery" className="flex items-center gap-2 text-xs font-bold text-cream/75 hover:text-mango transition">
            <ExternalLink className="w-3.5 h-3.5" /> Delivery Partner App
          </Link>
          <button
            onClick={handleResetDemo}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 py-2 text-xs font-bold text-cream cursor-pointer transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-cream/95 backdrop-blur-md border-b border-line px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-charcoal">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold", modeMeta.badgeClass)}>
              <span className={cn("h-2 w-2 rounded-full", modeMeta.dotClass)} />
              {modeMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className={cn("hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border", connected ? "bg-leaf-soft text-leaf-dark border-leaf/20" : "bg-tangerine-soft text-[#A8440A]")}>
              <Radio className="w-3 h-3" /> {connected ? "Live SSE" : "Polling"}
            </span>
            <button
              onClick={() => setSoundOn((v) => !v)}
              aria-label="Toggle order chime"
              className="h-9 px-3 rounded-full bg-white border border-line text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-leaf" /> : <VolumeX className="w-4 h-4 text-slate-warm" />}
              <span className="hidden sm:inline">{soundOn ? "Chime On" : "Muted"}</span>
            </button>
            <button
              onClick={exportCsv}
              className="h-9 px-3 rounded-full bg-charcoal text-mango text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 flex-1 overflow-x-hidden">
          {/* TAB: OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Total Revenue", val: formatINR(metrics.revenue), icon: IndianRupee, bg: "bg-mango text-charcoal" },
                  { label: "Total Orders", val: String(metrics.total), icon: TrendingUp, bg: "bg-white border border-line text-charcoal" },
                  { label: "Pending / Prep", val: `${metrics.pending} / ${metrics.preparing}`, icon: Clock, bg: "bg-chilli text-white" },
                  { label: "Active Riders", val: `${metrics.onlineRiders} / ${data.deliveryPartners.length}`, icon: Users, bg: "bg-leaf text-white" },
                ].map(({ label, val, icon: Icon, bg }) => (
                  <div key={label} className={cn("rounded-3xl p-5 shadow-sm flex flex-col justify-between gap-3", bg)}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">{label}</span>
                      <Icon className="w-4 h-4 opacity-80" />
                    </div>
                    <p className="font-display font-black text-2xl sm:text-3xl leading-none">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 rounded-3xl bg-white border border-line p-5 shadow-sm">
                  <h2 className="font-display font-bold text-lg text-charcoal mb-4">
                    Top Dish Revenue (₹ Demo Live)
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8DEC8" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5D584F" }} />
                        <YAxis tick={{ fontSize: 11, fill: "#5D584F" }} />
                        <Tooltip
                          formatter={(val) => [`₹${val}`, "Revenue"]}
                          contentStyle={{ borderRadius: 16, border: "1px solid #E8DEC8", background: "#FFF8EC" }}
                        />
                        <Bar dataKey="revenue" fill="#E83525" radius={[10, 10, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 rounded-3xl bg-white border border-line p-5 shadow-sm space-y-3">
                  <h2 className="font-display font-bold text-lg text-charcoal">Quick Kitchen Switch</h2>
                  <div className="grid grid-cols-2 gap-2">
                    {(["open", "busy", "pickup_only", "closed"] as RestaurantMode[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => updateRestaurant({ statusOverride: m }, `Restaurant is now ${RESTAURANT_MODE_META[m].label}`)}
                        className={cn(
                          "rounded-2xl border-2 py-3 px-2 text-xs font-extrabold cursor-pointer transition",
                          data.restaurant.statusOverride === m
                            ? "border-charcoal bg-mango-soft text-charcoal"
                            : "border-line bg-cream/60 text-slate-warm hover:border-charcoal/40"
                        )}
                      >
                        {RESTAURANT_MODE_META[m].label}
                      </button>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-line text-xs space-y-1 text-slate-warm">
                    <p>Completed orders: <strong className="text-charcoal">{metrics.completed}</strong></p>
                    <p>Cancelled / Rejected: <strong className="text-charcoal">{metrics.cancelled}</strong></p>
                    <p>Upcoming table bookings: <strong className="text-charcoal">{metrics.pendingRes}</strong></p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: LIVE KANBAN ORDERS */}
          {tab === "orders" && (
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-4 min-w-[1180px] items-start">
                {KANBAN_COLS.map((col) => {
                  const colOrders = data.orders.filter((o) => col.statuses.includes(o.status));
                  return (
                    <section
                      key={col.id}
                      className={cn(
                        "w-[260px] shrink-0 rounded-3xl bg-sand/75 border border-line border-t-4 p-3 space-y-3",
                        col.accent
                      )}
                    >
                      <div className="flex items-center justify-between px-1">
                        <h2 className="font-display font-bold text-sm text-charcoal">{col.title}</h2>
                        <span className="rounded-full bg-white border border-line px-2 py-0.5 text-[11px] font-extrabold text-charcoal">
                          {colOrders.length}
                        </span>
                      </div>

                      {colOrders.length === 0 ? (
                        <p className="text-[11px] text-slate-warm text-center py-6 bg-white/50 rounded-2xl">
                          Empty
                        </p>
                      ) : (
                        colOrders.map((order: Order) => (
                          <div key={order.id} className="rounded-2xl bg-white border border-line p-3.5 shadow-sm space-y-2.5">
                            <div className="flex items-center justify-between">
                              <Link href={`/track/${order.id}`} className="font-display font-extrabold text-sm text-charcoal hover:text-chilli">
                                #{order.orderNumber}
                              </Link>
                              <span className="text-[10px] font-bold text-slate-warm">
                                {formatISTTime(order.createdAt)}
                              </span>
                            </div>

                            <div className="text-xs space-y-1">
                              <p className="font-bold text-charcoal">{order.customerName}</p>
                              <p className="text-slate-warm line-clamp-2">
                                {order.items.map((i) => `${i.quantity}× ${i.foodName}`).join(", ")}
                              </p>
                              <div className="flex items-center justify-between pt-1">
                                <span className="font-display font-extrabold text-sm text-chilli">
                                  {formatINR(order.totalPaise)}
                                </span>
                                <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold uppercase text-charcoal">
                                  {order.paymentMethod}
                                </span>
                              </div>
                            </div>

                            {/* Contextual Workflow Actions */}
                            <div className="pt-2 border-t border-line/70 space-y-1.5">
                              {order.status === "placed" && (
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    onClick={() => orderAction(order.id, { action: "set_status", status: "confirmed", note: "Accepted by kitchen manager." }, `Accepted #${order.orderNumber}`)}
                                    className="rounded-xl bg-leaf text-white py-1.5 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                                  </button>
                                  <button
                                    onClick={() => orderAction(order.id, { action: "cancel", status: "rejected", reason: "Kitchen unable to accept right now." }, `Rejected #${order.orderNumber}`)}
                                    className="rounded-xl bg-chilli-soft text-chilli-dark py-1.5 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> Reject
                                  </button>
                                </div>
                              )}
                              {order.status === "confirmed" && (
                                <button
                                  onClick={() => orderAction(order.id, { action: "set_status", status: "preparing", note: "Chef started preparing your order." }, `Preparing #${order.orderNumber}`)}
                                  className="w-full rounded-xl bg-mango text-charcoal py-1.5 text-[11px] font-extrabold cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <ChefHat className="w-3.5 h-3.5" /> Start Preparing
                                </button>
                              )}
                              {order.status === "preparing" && (
                                <button
                                  onClick={() => orderAction(order.id, { action: "set_status", status: "ready_for_pickup", note: "Food packed hot and sealed." }, `#${order.orderNumber} ready!`)}
                                  className="w-full rounded-xl bg-leaf text-white py-1.5 text-[11px] font-extrabold cursor-pointer"
                                >
                                  Mark Ready
                                </button>
                              )}
                              {(order.status === "ready_for_pickup" || order.status === "partner_assigned") && (
                                order.orderType.includes("pickup") ? (
                                  <button
                                    onClick={() => orderAction(order.id, { action: "set_status", status: "delivered", note: "Collected by customer at counter." }, `#${order.orderNumber} handed over!`)}
                                    className="w-full rounded-xl bg-charcoal text-mango py-1.5 text-[11px] font-extrabold cursor-pointer"
                                  >
                                    Complete Pickup
                                  </button>
                                ) : (
                                  <select
                                    defaultValue={order.deliveryPartnerId ?? ""}
                                    onChange={(e) => {
                                      if (!e.target.value) return;
                                      orderAction(order.id, { action: "assign_partner", partnerId: e.target.value }, `Partner assigned to #${order.orderNumber}`);
                                    }}
                                    className="w-full h-8 rounded-xl bg-cream border border-line px-2 text-[11px] font-bold"
                                  >
                                    <option value="">Assign Rider...</option>
                                    {data.deliveryPartners.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name} ({p.isOnline ? "Online" : "Offline"})
                                      </option>
                                    ))}
                                  </select>
                                )
                              )}
                              {order.deliveryPartnerName && (
                                <p className="text-[10px] font-bold text-leaf-dark">
                                  Rider: {order.deliveryPartnerName}
                                </p>
                              )}
                              <div className="flex items-center justify-between text-[10px] font-bold pt-0.5">
                                <span className="text-slate-warm">OTP: {order.deliveryOtp}</span>
                                <Link href={`/track/${order.id}`} className="text-chilli hover:underline">
                                  Tracker →
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </section>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: MENU MANAGER */}
          {tab === "menu" && (
            <div className="space-y-6">
              <form onSubmit={handleAddDish} className="rounded-3xl bg-white border border-line p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-warm uppercase">New Dish Name</label>
                  <input value={newDishName} onChange={(e) => setNewDishName(e.target.value)} placeholder="E.g. Afghani Chicken Malai Tikka" className="mt-1 w-full h-10 rounded-xl bg-cream border border-line px-3 text-sm" />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-warm uppercase">Category</label>
                  <select value={newDishCat} onChange={(e) => setNewDishCat(e.target.value)} className="mt-1 w-full h-10 rounded-xl bg-cream border border-line px-3 text-xs font-bold">
                    {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-warm uppercase">Price (₹)</label>
                  <input type="number" value={newDishPrice} onChange={(e) => setNewDishPrice(e.target.value)} className="mt-1 w-full h-10 rounded-xl bg-cream border border-line px-3 text-sm font-bold" />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNewDishVeg((v) => !v)}
                    className={cn("h-10 px-3 rounded-xl border text-xs font-bold cursor-pointer", newDishVeg ? "bg-leaf-soft border-leaf text-leaf-dark" : "bg-chilli-soft border-chilli text-chilli-dark")}
                  >
                    {newDishVeg ? "Veg" : "Non-Veg"}
                  </button>
                  <button type="submit" className="flex-1 h-10 rounded-xl bg-chilli text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer">
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between gap-3">
                <input
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Filter dishes..."
                  className="h-10 w-64 rounded-full bg-white border border-line px-4 text-xs font-medium"
                />
                <span className="text-xs font-bold text-slate-warm">{filteredMenu.length} dishes live</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredMenu.map((item) => (
                  <div key={item.id} className="rounded-2xl bg-white border border-line p-3.5 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-xl object-cover bg-sand shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <VegBadge isVeg={item.isVeg} />
                        <p className="font-display font-bold text-sm text-charcoal truncate">{item.name}</p>
                      </div>
                      <p className="text-xs font-extrabold text-chilli mt-0.5">
                        {formatINR(item.discountPricePaise ?? item.pricePaise)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => toggleStock(item.id, !item.inStock)}
                          className={cn(
                            "rounded-full px-3 py-1 text-[10px] font-extrabold uppercase cursor-pointer",
                            item.inStock ? "bg-leaf-soft text-leaf-dark" : "bg-chilli text-white"
                          )}
                        >
                          {item.inStock ? "In Stock" : "Out of Stock"}
                        </button>
                        <button
                          onClick={() => handleDeleteDish(item.id)}
                          aria-label="Delete dish"
                          className="ml-auto text-slate-warm hover:text-chilli cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: RESTAURANT CONTROLS & BRANDING */}
          {tab === "controls" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white border border-line p-6 space-y-4">
                <h2 className="font-display font-bold text-xl text-charcoal">Live Kitchen Status</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(RESTAURANT_MODE_META) as RestaurantMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => updateRestaurant({ statusOverride: m })}
                      className={cn(
                        "rounded-2xl border-2 px-3 py-2.5 text-xs font-bold cursor-pointer transition",
                        data.restaurant.statusOverride === m ? "border-chilli bg-chilli-soft text-chilli-dark" : "border-line bg-cream/60 text-charcoal"
                      )}
                    >
                      {RESTAURANT_MODE_META[m].label}
                    </button>
                  ))}
                </div>
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-bold text-slate-warm">Public Status Announcement</label>
                  <div className="flex gap-2">
                    <input value={statusNoteInput} onChange={(e) => setStatusNoteInput(e.target.value)} className="flex-1 h-10 rounded-xl bg-cream border border-line px-3 text-xs font-medium" />
                    <button onClick={() => updateRestaurant({ statusNote: statusNoteInput })} className="px-4 rounded-xl bg-charcoal text-mango text-xs font-bold cursor-pointer">
                      Save
                    </button>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t border-line">
                  {(
                    [
                      ["deliveryEnabled", "Home Delivery Enabled"],
                      ["pickupEnabled", "Restaurant Pickup Enabled"],
                      ["ordersPaused", "Emergency Pause Immediate Orders"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between text-sm font-semibold py-1 cursor-pointer">
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(data.restaurant[key])}
                        onChange={(e) => updateRestaurant({ [key]: e.target.checked })}
                        className="accent-[#087F5B] w-4 h-4"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-line p-6 space-y-4">
                <h2 className="font-display font-bold text-xl text-charcoal">Live White-Label Branding</h2>
                <p className="text-xs text-slate-warm">
                  Impress clients during demos by typing their own restaurant name—updates the storefront instantly!
                </p>
                <div className="flex gap-2">
                  <input value={brandInput} onChange={(e) => setBrandInput(e.target.value)} placeholder="Brand Name" className="flex-1 h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-bold" />
                  <button
                    onClick={() => updateRestaurant({ brandName: brandInput || "ZESTO" }, `Rebranded live to ${brandInput}!`)}
                    className="px-5 rounded-2xl bg-chilli text-white text-xs font-extrabold cursor-pointer"
                  >
                    Apply Live
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="rounded-2xl bg-sand p-3">
                    <p className="text-slate-warm font-bold">Min Order</p>
                    <p className="font-display font-extrabold text-lg">{formatINR(data.restaurant.minOrderPaise)}</p>
                  </div>
                  <div className="rounded-2xl bg-sand p-3">
                    <p className="text-slate-warm font-bold">Delivery Fee</p>
                    <p className="font-display font-extrabold text-lg">{formatINR(data.restaurant.deliveryFeePaise)}</p>
                  </div>
                  <div className="rounded-2xl bg-sand p-3">
                    <p className="text-slate-warm font-bold">Packaging Fee</p>
                    <p className="font-display font-extrabold text-lg">{formatINR(data.restaurant.packagingFeePaise)}</p>
                  </div>
                  <div className="rounded-2xl bg-sand p-3">
                    <p className="text-slate-warm font-bold">GST Rate</p>
                    <p className="font-display font-extrabold text-lg">{data.restaurant.gstRatePercent}%</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SLOTS & TABLES */}
          {tab === "slots" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white border border-line p-5 space-y-3">
                <h2 className="font-display font-bold text-xl text-charcoal">Delivery & Pickup Time Slots</h2>
                {data.slots.map((s) => (
                  <div key={s.id} className="rounded-2xl bg-cream border border-line p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-charcoal">{s.label}</p>
                      <p className="text-[11px] text-slate-warm">
                        Delivery: {s.bookedDeliveryOrders}/{s.maxDeliveryOrders} • Pickup: {s.bookedPickupOrders}/{s.maxPickupOrders}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        await fetch("/api/slots", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: s.id, isBlocked: !s.isBlocked }),
                        });
                        toast.success(s.isBlocked ? "Slot reopened" : "Slot blocked");
                        refresh();
                      }}
                      className={cn("rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer", s.isBlocked ? "bg-leaf text-white" : "bg-chilli-soft text-chilli-dark")}
                    >
                      {s.isBlocked ? "Unblock" : "Block"}
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-white border border-line p-5 space-y-3">
                <h2 className="font-display font-bold text-xl text-charcoal">Table Reservations</h2>
                {data.reservations.map((r) => (
                  <div key={r.id} className="rounded-2xl bg-cream border border-line p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm">{r.referenceCode} • {r.customerName}</span>
                      <span className="rounded-full bg-mango-soft text-charcoal px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-warm">
                      {r.date} • {r.timeSlot} • {r.guests} guests • {r.seatingPreference} ({r.tableLabel})
                    </p>
                    <div className="flex gap-2">
                      {(["confirmed", "seated", "completed", "cancelled"] as const).map((st) => (
                        <button
                          key={st}
                          onClick={async () => {
                            await fetch("/api/reservations", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: r.id, status: st }),
                            });
                            toast.success(`Reservation marked ${st}`);
                            refresh();
                          }}
                          className="rounded-lg bg-white border border-line px-2.5 py-1 text-[10px] font-bold capitalize hover:bg-charcoal hover:text-mango cursor-pointer"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: RIDERS & AUDIT LOGS */}
          {tab === "team" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white border border-line p-5 space-y-3">
                <h2 className="font-display font-bold text-xl text-charcoal">Delivery Fleet</h2>
                {data.deliveryPartners.map((p) => (
                  <div key={p.id} className="rounded-2xl bg-cream border border-line p-4 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.avatarUrl} alt={p.name} className="w-12 h-12 rounded-2xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-bold text-sm">{p.name}</p>
                      <p className="text-[11px] text-slate-warm">{p.vehicleNumber} • {p.completedDeliveries} trips • {p.rating}★</p>
                      <p className="text-[11px] font-bold text-chilli">Pending COD: {formatINR(p.pendingCashPaise)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-bold", p.isOnline ? "bg-leaf-soft text-leaf-dark" : "bg-sand-deep text-slate-warm")}>
                        {p.isOnline ? "Online" : "Offline"}
                      </span>
                      {p.pendingCashPaise > 0 && (
                        <button
                          onClick={async () => {
                            await fetch("/api/delivery", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ partnerId: p.id, settleCash: true }),
                            });
                            toast.success(`Settled COD cash from ${p.name}`);
                            refresh();
                          }}
                          className="text-[10px] font-bold text-leaf-dark underline cursor-pointer"
                        >
                          Settle Cash
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-white border border-line p-5 space-y-3">
                <h2 className="font-display font-bold text-xl text-charcoal">Live Audit Logs</h2>
                <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                  {data.auditLogs.map((log) => (
                    <div key={log.id} className="rounded-2xl bg-cream border border-line p-3 text-xs">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-chilli">{log.action}</span>
                        <span className="text-slate-warm">{formatISTTime(log.timestamp)}</span>
                      </div>
                      <p className="text-charcoal/85 mt-0.5">{log.details}</p>
                      <p className="text-[10px] text-slate-warm mt-0.5">Actor: {log.actorName} ({log.actorRole})</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
