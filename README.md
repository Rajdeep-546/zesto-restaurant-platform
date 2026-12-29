# ZESTO — Local Restaurant & Food Delivery Platform (PWA)

A modern, vibrant, mobile-first restaurant & food delivery **Progressive Web Application (PWA)** built with **Next.js App Router, TypeScript, Tailwind CSS, GSAP, Motion for React, and Zustand**. Designed for real local restaurants and live client demos, it unites **three interconnected real-time portals** powered by a centralized backend and Server-Sent Events (SSE).

> **Live Public Demo:** https://zesto-demo-553709884356.asia-southeast1.run.app

---

## Key Features & Three Connected Portals

| Portal | Route(s) | Highlights |
| --- | --- | --- |
| **Customer Storefront & PWA** | `/`, `/menu`, `/food/[slug]`, `/cart`, `/checkout`, `/track/[id]`, `/reservation`, `/orders`, `/profile` | 5-slide auto-sliding hero carousel, GSAP ScrollTrigger biryani showcase, live kitchen status strip, 32 dishes across 10 categories, instant search & filters, customization bottom sheet, flying-food-to-cart animation, smart time slots, table booking, OTP delivery tracker, verified reviews, PWA manifest & service worker |
| **Admin & Kitchen Management** | `/admin` | Live Kanban order board with audio chime, Recharts revenue chart, CSV export, Menu Manager (add/delete dishes & live stock toggles), live **white-label brand renaming**, restaurant status override (`Open`, `Busy`, `Pickup Only`, `Closed`), slot blocking, table reservation management, rider COD settlement, audit logs, and one-click **Reset Demo Data** |
| **Delivery Partner App** | `/delivery` | High-contrast dark mobile-first UI for one-handed use, partner switcher, `ONLINE / OFFLINE` toggle, earnings & COD cash tracker, Google Maps directions, customer call link, consent-based location-sharing timestamp toggle, step-by-step workflow buttons, 4-digit OTP completion, and issue alerts to Admin |

---

## Brand & Color Palette

| Token | Role | Hex |
| --- | --- | --- |
| **Primary Chilli Red** | CTAs, cart badge, discount tags, hero accents | `#E83525` (`#F23B2A`) |
| **Mango Yellow** | Highlights, stickers, ratings, OTP badge | `#FFC928` |
| **Fresh Leaf Green** | Open status, Veg badge, available slots | `#087F5B` |
| **Tangerine Orange** | Spice meter, limited slots, kitchen load | `#F26D21` |
| **Warm Cream Canvas** | Primary background | `#FFF8EC` |
| **Soft Sand** | Secondary surface bands | `#F6EDE0` |
| **Deep Charcoal Ink** | Typography, editorial footer, rider portal | `#1B1B19` |

**Typography:** `Bricolage Grotesque` (Display & Headings) · `DM Sans` (Body) · `Caveat` (Hand-lettered stickers)

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, standalone output), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Lucide React, Sonner toasts
- **Motion:** GSAP + ScrollTrigger, Motion for React, `canvas-confetti`
- **State & Validation:** Zustand (persisted cart, favourites, recently viewed, profile), Zod
- **Charts:** Recharts
- **Real-time Sync:** Server-Sent Events (`/api/events`) with polling fallback
- **PWA:** Web App Manifest (`/manifest.json`), Service Worker (`/sw.js` caching only public assets)
- **Production DB Ready:** Normalized PostgreSQL / Supabase migration with RLS & atomic slot booking RPC ([`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql))

---

## Project Structure

```text
├── public/
│   ├── icon.svg                 # Custom ZESTO brand icon
│   ├── manifest.json            # Installable PWA manifest
│   └── sw.js                    # Safe public-asset service worker
├── src/
│   ├── app/
│   │   ├── page.tsx             # Customer homepage
│   │   ├── menu/page.tsx        # Searchable & filterable menu catalog
│   │   ├── food/[slug]/page.tsx # Full dish detail & customization page
│   │   ├── cart/page.tsx        # Full shopping cart
│   │   ├── checkout/page.tsx    # Delivery/pickup checkout & smart time slots
│   │   ├── track/[id]/page.tsx  # Real-time order tracker, OTP, invoice & review
│   │   ├── reservation/page.tsx # Table reservation booking
│   │   ├── orders/page.tsx      # Order history & reorder
│   │   ├── profile/page.tsx     # Account, saved addresses & sandbox OTP login
│   │   ├── admin/page.tsx       # Admin Kanban & management dashboard
│   │   ├── delivery/page.tsx    # Mobile-first delivery partner app
│   │   ├── sitemap.ts           # Dynamic SEO sitemap
│   │   ├── robots.ts            # Robots rules protecting private routes
│   │   └── api/                 # REST & SSE API routes (state, events, orders, menu, slots, reservations, delivery, restaurant, reset)
│   ├── components/
│   │   ├── cart/                # Slide-over CartDrawer
│   │   ├── food/                # FoodCard & FoodQuickViewModal
│   │   ├── home/                # HeroCarousel, SignatureScrollShowcase, HomeClient
│   │   ├── layout/              # SiteHeader, MobileBottomNav, SiteFooter
│   │   ├── motion/              # FlyingCartLayer
│   │   ├── pwa/                 # PwaRegistrar
│   │   └── ui/                  # VegBadge, SpiceMeter, RatingPill
│   └── lib/
│       ├── hooks/               # useZestoData (SSE + polling fallback)
│       ├── server/db.ts         # Persistent server store, billing engine & event bus
│       ├── store/cart-store.ts  # Zustand persisted store
│       ├── seed-data.ts         # 10 categories, 32 dishes, coupons, slots, demo orders
│       ├── types.ts             # Domain TypeScript types
│       └── utils.ts             # INR paise formatting, IST helpers, status meta
└── supabase/
    └── migrations/0001_init.sql # Production PostgreSQL / Supabase schema + RLS + RPC
```

---

## Local Setup (Zero External Keys Required)

```bash
git clone https://github.com/Rajdeep-546/zesto-restaurant-platform.git
cd zesto-restaurant-platform
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. In Demo / Sandbox mode (default), data persists in `.data/zesto-db.json` and syncs live across tabs via `/api/events`.

### Build for Production

```bash
npm run build
npm run start
```

With `output: "standalone"` configured in [`next.config.ts`](./next.config.ts), `.next/standalone` packages a compact production server ideal for **Google Cloud Run**, Docker, or self-hosting. It is also ready for 1-click deployment on **Vercel**.

---

## API Routes Overview

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/state` | `GET` | Live restaurant state snapshot + kitchen workload |
| `/api/events` | `GET` | Server-Sent Events (SSE) real-time update stream |
| `/api/orders` | `GET`, `POST` | List orders / create order (server-side paise billing, stock check, idempotency, atomic slot increment) |
| `/api/orders/[id]` | `GET`, `PATCH` | Order lifecycle updates, partner assignment, OTP verification, issue reports, refunds, cancellations & verified reviews |
| `/api/menu` | `POST`, `PATCH`, `DELETE` | Add dishes, toggle stock, edit details, delete dishes |
| `/api/restaurant` | `PATCH` | Live status override, hours, fees, toggles & white-label brand name |
| `/api/slots` | `PATCH` | Block/unblock booking slots and update capacities |
| `/api/reservations` | `GET`, `POST`, `PATCH` | Conflict-free table reservations & status updates |
| `/api/delivery` | `PATCH` | Rider availability, GPS consent flag & COD cash settlement |
| `/api/reset` | `POST` | Restore fresh showcase demo data |

---

## 2-Minute Client Demo Script

1. Open `/` — show the **5-slide animated hero carousel**, live kitchen strip, categories, exclusive coupons, and **GSAP ScrollTrigger biryani showcase**.
2. Tap any dish → customize portion & add-ons → **Add to Cart** (flying thumbnail animation arcs into the cart badge).
3. Go to `/checkout` → choose **Scheduled Delivery** → showcase color-coded **Smart Time Slots** → apply `ZESTO50` → place an order in Sandbox UPI/Razorpay mode.
4. Keep `/track/[id]` open and switch to `/admin` in a second tab:
   - Accept → Start Preparing → Mark Ready → Assign **Arjun Rao**.
   - Open **Kitchen & Brand**, enter the client's restaurant name, click **Apply Live** to rebrand the storefront instantaneously.
5. Open `/delivery` on mobile width → **Confirm Food Pickup → Start Delivery → Arrived at Customer Location** → enter the **4-digit OTP** from `/track/[id]` to complete the order live across all three portals.
6. Hit **Reset Demo Data** in `/admin` to reset cleanly before your next demo.

---

## Moving to Production (External Credentials)

Copy [`.env.example`](./.env.example) to `.env.local` and supply your production credentials:

- **Supabase (PostgreSQL + Auth + Realtime + Storage):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — run [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql).
- **Payments (Razorpay):** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Maps (Optional):** `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- **Web Push Notifications (VAPID):** `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
- **SMS / WhatsApp Alerts (Optional):** `SMS_PROVIDER_API_KEY`, `WHATSAPP_CLOUD_TOKEN`

> **Sandbox Notice:** UPI/Razorpay payments, Phone OTP login, and rider location timestamps operate in clearly labeled **Demo Sandbox Mode** until production credentials are configured. No real charges or simulated live GPS movement are performed.
