export type UserRole = "customer" | "delivery_partner" | "staff" | "manager" | "super_admin";

export type RestaurantMode =
  | "open"
  | "closed"
  | "opening_soon"
  | "closing_soon"
  | "busy"
  | "temporarily_closed"
  | "delivery_unavailable"
  | "pickup_only"
  | "scheduled_only";

export type OrderType = "delivery" | "pickup" | "scheduled_delivery" | "scheduled_pickup";

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "partner_assigned"
  | "picked_up"
  | "out_for_delivery"
  | "arriving_soon"
  | "delivered"
  | "rejected"
  | "cancelled"
  | "delayed"
  | "attempt_failed"
  | "refund_initiated"
  | "refund_completed";

export type PaymentMethod = "cod" | "upi" | "razorpay";
export type PaymentStatus = "pending" | "paid" | "failed" | "refund_initiated" | "refunded";
export type ReservationStatus = "pending" | "confirmed" | "seated" | "completed" | "cancelled";

export interface RestaurantSettings {
  id: string;
  brandName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  areaLabel: string;
  pincode: string;
  serviceRadiusKm: number;
  minOrderPaise: number;
  deliveryFeePaise: number;
  freeDeliveryAbovePaise: number;
  packagingFeePaise: number;
  gstRatePercent: number;
  avgPrepMins: number;
  avgDeliveryMins: number;
  kitchenCapacity: number;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  scheduledOrdersEnabled: boolean;
  tableBookingEnabled: boolean;
  ordersPaused: boolean;
  statusOverride: RestaurantMode;
  statusNote: string;
  openTime: string;
  closeTime: string;
  nextOpeningLabel: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  demoMode: boolean;
}

export interface FoodCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  accentHex: string;
  tintHex: string;
  sortOrder: number;
  isActive: boolean;
}

export interface FoodVariant {
  id: string;
  name: string;
  priceDeltaPaise: number;
  isDefault?: boolean;
}

export interface FoodAddon {
  id: string;
  name: string;
  pricePaise: number;
  isVeg: boolean;
}

export interface FoodItem {
  id: string;
  categoryId: string;
  categorySlug: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  pricePaise: number;
  discountPricePaise?: number;
  isVeg: boolean;
  spiceLevel: 0 | 1 | 2 | 3;
  prepTimeMins: number;
  calories: number;
  servingInfo: string;
  allergens: string[];
  tags: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  isActive: boolean;
  isBestseller?: boolean;
  isFeatured?: boolean;
  isTodaysSpecial?: boolean;
  isChefPick?: boolean;
  isCombo?: boolean;
  variants: FoodVariant[];
  addons: FoodAddon[];
}

export interface DeliveryPartner {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  vehicleType: string;
  avatarUrl: string;
  isOnline: boolean;
  isAvailable: boolean;
  rating: number;
  completedDeliveries: number;
  todayEarningsPaise: number;
  pendingCashPaise: number;
  currentZone: string;
  lastLat: number;
  lastLng: number;
  lastLocationAt: string;
  sharingLocation: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percent" | "flat";
  discountValue: number; // percent (e.g. 20) or flat paise (e.g. 7500)
  minOrderPaise: number;
  maxDiscountPaise?: number;
  isActive: boolean;
  accentHex: string;
}

export interface BookingSlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  dateLabel: string;
  maxDeliveryOrders: number;
  bookedDeliveryOrders: number;
  maxPickupOrders: number;
  bookedPickupOrders: number;
  isBlocked: boolean;
}

export interface OrderItem {
  id: string;
  foodItemId: string;
  foodName: string;
  foodImage: string;
  isVeg: boolean;
  variantName?: string;
  addons: { id: string; name: string; pricePaise: number }[];
  specialNote?: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  actorRole: UserRole;
  timestamp: string;
}

export interface DeliveryAddress {
  label: string;
  recipientName: string;
  phone: string;
  houseNo: string;
  street: string;
  landmark?: string;
  area: string;
  pincode: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  status: OrderStatus;
  slotId?: string;
  slotLabel?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: DeliveryAddress;
  instructions?: string;
  items: OrderItem[];
  subtotalPaise: number;
  discountPaise: number;
  couponCode?: string;
  packagingFeePaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  deliveryPartnerId?: string;
  deliveryPartnerName?: string;
  deliveryPartnerPhone?: string;
  deliveryOtp: string;
  etaMinutes: number;
  cancellationReason?: string;
  issueReport?: {
    type: string;
    notes: string;
    reportedAt: string;
    partnerName: string;
  };
  cashCollected: boolean;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
  history: OrderStatusEvent[];
  reviewed?: boolean;
}

export interface RestaurantTable {
  id: string;
  label: string;
  seats: number;
  zone: "Indoor AC" | "Courtyard Garden" | "Window Booth" | "Family Lounge";
  isActive: boolean;
}

export interface TableReservation {
  id: string;
  referenceCode: string;
  tableId?: string;
  tableLabel?: string;
  customerName: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  guests: number;
  seatingPreference: RestaurantTable["zone"];
  occasion?: string;
  notes?: string;
  status: ReservationStatus;
  createdAt: string;
}

export interface Review {
  id: string;
  orderId?: string;
  foodItemId?: string;
  foodName?: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  audience: "customer" | "admin" | "delivery";
  title: string;
  body: string;
  orderId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  details: string;
  timestamp: string;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  email: string;
  loyaltyPoints: number;
  savedAddresses: DeliveryAddress[];
  notifOrderUpdates: boolean;
  notifOffers: boolean;
  loggedIn: boolean;
}

export interface DatabaseState {
  restaurant: RestaurantSettings;
  categories: FoodCategory[];
  menu: FoodItem[];
  deliveryPartners: DeliveryPartner[];
  coupons: Coupon[];
  slots: BookingSlot[];
  tables: RestaurantTable[];
  reservations: TableReservation[];
  orders: Order[];
  reviews: Review[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  demoNote: string;
  updatedAt: string;
}
