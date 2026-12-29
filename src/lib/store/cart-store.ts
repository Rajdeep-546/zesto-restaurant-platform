"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CustomerProfile, FoodAddon, FoodItem, FoodVariant, OrderType } from "@/lib/types";

export interface CartEntry {
  key: string;
  foodItemId: string;
  slug: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  basePricePaise: number;
  variant?: FoodVariant;
  addons: FoodAddon[];
  specialNote?: string;
  quantity: number;
}

export interface FlyAnimationEvent {
  id: number;
  imageUrl: string;
  startX: number;
  startY: number;
}

interface CartState {
  items: CartEntry[];
  couponCode: string;
  orderType: OrderType;
  selectedSlotId: string;
  favourites: string[];
  recentlyViewed: string[];
  deliveryArea: string;
  quickViewSlug: string | null;
  cartDrawerOpen: boolean;
  flyEvents: FlyAnimationEvent[];
  profile: CustomerProfile;

  addItem: (
    dish: FoodItem,
    options?: {
      variant?: FoodVariant;
      addons?: FoodAddon[];
      specialNote?: string;
      quantity?: number;
      origin?: { x: number; y: number };
    }
  ) => void;
  updateQty: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  setCouponCode: (code: string) => void;
  setOrderType: (type: OrderType) => void;
  setSelectedSlotId: (slotId: string) => void;
  toggleFavourite: (foodId: string) => void;
  addRecentlyViewed: (foodId: string) => void;
  setDeliveryArea: (area: string) => void;
  openQuickView: (slug: string | null) => void;
  setCartDrawerOpen: (open: boolean) => void;
  removeFlyEvent: (id: number) => void;
  updateProfile: (patch: Partial<CustomerProfile>) => void;
  addSavedAddress: (addr: CustomerProfile["savedAddresses"][number]) => void;
}

export function cartEntryUnitPrice(entry: CartEntry): number {
  return (
    entry.basePricePaise +
    (entry.variant?.priceDeltaPaise ?? 0) +
    entry.addons.reduce((s, a) => s + a.pricePaise, 0)
  );
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: "",
      orderType: "delivery",
      selectedSlotId: "",
      favourites: ["item_1", "item_5", "item_19"],
      recentlyViewed: [],
      deliveryArea: "Indiranagar, Bengaluru",
      quickViewSlug: null,
      cartDrawerOpen: false,
      flyEvents: [],
      profile: {
        name: "Aarav Mehta",
        phone: "+91 98450 99887",
        email: "aarav.mehta@example.in",
        loyaltyPoints: 420,
        loggedIn: true,
        notifOrderUpdates: true,
        notifOffers: true,
        savedAddresses: [
          {
            label: "Home",
            recipientName: "Aarav Mehta",
            phone: "+91 98450 99887",
            houseNo: "Flat 304, Saffron Residency",
            street: "12th Main Road, HAL 2nd Stage",
            landmark: "Near Central Park",
            area: "Indiranagar",
            pincode: "560038",
          },
          {
            label: "Office",
            recipientName: "Aarav Mehta",
            phone: "+91 98450 99887",
            houseNo: "Suite 502, Brigade Studio",
            street: "100 Feet Road",
            landmark: "Beside Metro Gate B",
            area: "Indiranagar",
            pincode: "560038",
          },
        ],
      },

      addItem: (dish, options) => {
        const variant =
          options?.variant ?? dish.variants.find((v) => v.isDefault) ?? dish.variants[0];
        const addons = [...(options?.addons ?? [])].sort((a, b) => a.id.localeCompare(b.id));
        const specialNote = options?.specialNote?.trim() || "";
        const qty = options?.quantity ?? 1;
        const key = `${dish.id}__${variant?.id ?? "base"}__${addons.map((a) => a.id).join(",")}__${specialNote}`;

        set((state) => {
          const existing = state.items.find((i) => i.key === key);
          const nextItems = existing
            ? state.items.map((i) =>
                i.key === key ? { ...i, quantity: Math.min(25, i.quantity + qty) } : i
              )
            : [
                ...state.items,
                {
                  key,
                  foodItemId: dish.id,
                  slug: dish.slug,
                  name: dish.name,
                  imageUrl: dish.imageUrl,
                  isVeg: dish.isVeg,
                  basePricePaise: dish.discountPricePaise ?? dish.pricePaise,
                  variant,
                  addons,
                  specialNote: specialNote || undefined,
                  quantity: qty,
                },
              ];

          const nextFly = options?.origin
            ? [
                ...state.flyEvents,
                {
                  id: Date.now() + Math.random(),
                  imageUrl: dish.imageUrl,
                  startX: options.origin.x,
                  startY: options.origin.y,
                },
              ]
            : state.flyEvents;

          return { items: nextItems, flyEvents: nextFly };
        });
      },

      updateQty: (key, delta) => {
        set((state) => ({
          items: state.items
            .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
            .filter((i) => i.quantity > 0),
        }));
      },

      removeItem: (key) => {
        set((state) => ({ items: state.items.filter((i) => i.key !== key) }));
      },

      clearCart: () => set({ items: [], couponCode: "" }),
      setCouponCode: (couponCode) => set({ couponCode }),
      setOrderType: (orderType) => set({ orderType }),
      setSelectedSlotId: (selectedSlotId) => set({ selectedSlotId }),

      toggleFavourite: (foodId) => {
        set((state) => ({
          favourites: state.favourites.includes(foodId)
            ? state.favourites.filter((id) => id !== foodId)
            : [...state.favourites, foodId],
        }));
      },

      addRecentlyViewed: (foodId) => {
        set((state) => ({
          recentlyViewed: [foodId, ...state.recentlyViewed.filter((id) => id !== foodId)].slice(
            0,
            8
          ),
        }));
      },

      setDeliveryArea: (deliveryArea) => set({ deliveryArea }),
      openQuickView: (quickViewSlug) => set({ quickViewSlug }),
      setCartDrawerOpen: (cartDrawerOpen) => set({ cartDrawerOpen }),
      removeFlyEvent: (id) =>
        set((state) => ({ flyEvents: state.flyEvents.filter((e) => e.id !== id) })),
      updateProfile: (patch) =>
        set((state) => ({ profile: { ...state.profile, ...patch } })),
      addSavedAddress: (addr) => {
        const current = get().profile.savedAddresses;
        set((state) => ({
          profile: { ...state.profile, savedAddresses: [addr, ...current] },
        }));
      },
    }),
    {
      name: "zesto-cart-v1",
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        orderType: state.orderType,
        selectedSlotId: state.selectedSlotId,
        favourites: state.favourites,
        recentlyViewed: state.recentlyViewed,
        deliveryArea: state.deliveryArea,
        profile: state.profile,
      }),
    }
  )
);
