import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { FoodQuickViewModal } from "@/components/food/FoodQuickViewModal";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { FlyingCartLayer } from "@/components/motion/FlyingCartLayer";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";

export const metadata: Metadata = {
  title: "ZESTO — Good Food. Great Mood. | Local Restaurant & Fast Delivery",
  description:
    "Order fresh Hyderabadi Chicken Biryani, royal Indian thalis, crispy burgers, wood-fired pizzas, and street-style momos with live order tracking, smart time slots, and table reservations.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "ZESTO — Good Food. Great Mood.",
    description: "Vibrant local restaurant & food delivery platform with real-time kitchen tracking.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#E83525",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: "ZESTO",
  servesCuisine: ["Indian", "Biryani", "Burgers", "Pizza", "Indo-Chinese"],
  priceRange: "₹₹",
  address: {
    "@type": "PostalAddress",
    streetAddress: "14, MG Road Food Square",
    addressLocality: "Indiranagar, Bengaluru",
    postalCode: "560038",
    addressCountry: "IN",
  },
  openingHours: "Mo-Su 11:00-23:30",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700;800&family=Caveat:wght@600;700&family=DM+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-cream text-charcoal">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <PwaRegistrar />
        <SiteHeader />
        <main className="flex-1" id="top">
          {children}
        </main>
        <SiteFooter />
        <MobileBottomNav />
        <CartDrawer />
        <FoodQuickViewModal />
        <FlyingCartLayer />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#1B1B19",
              color: "#FFF8EC",
              border: "1px solid rgba(255,201,40,0.3)",
              borderRadius: "9999px",
              fontFamily: "var(--font-dm-sans), sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
