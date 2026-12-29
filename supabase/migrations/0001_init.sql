-- ============================================================================
-- ZESTO Local Restaurant & Food Delivery Platform
-- Normalized PostgreSQL / Supabase Migration (0001_init.sql)
-- Monetary values stored in integer PAISE (INR * 100) to avoid float errors.
-- Timezone convention: Asia/Kolkata (UTC+05:30).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------- ENUMS ----------
create type user_role as enum ('customer', 'delivery_partner', 'staff', 'manager', 'super_admin');
create type restaurant_mode as enum (
  'open', 'closed', 'opening_soon', 'closing_soon', 'busy',
  'temporarily_closed', 'delivery_unavailable', 'pickup_only', 'scheduled_only'
);
create type order_type as enum ('delivery', 'pickup', 'scheduled_delivery', 'scheduled_pickup');
create type order_status as enum (
  'placed', 'confirmed', 'preparing', 'ready_for_pickup',
  'partner_assigned', 'picked_up', 'out_for_delivery', 'arriving_soon',
  'delivered', 'rejected', 'cancelled', 'delayed', 'attempt_failed',
  'refund_initiated', 'refund_completed'
);
create type payment_method as enum ('cod', 'upi', 'razorpay');
create type payment_status as enum ('pending', 'paid', 'failed', 'refund_initiated', 'refunded');
create type reservation_status as enum ('pending', 'confirmed', 'seated', 'completed', 'cancelled');

-- ---------- USERS & PROFILES ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'customer',
  full_name text not null,
  phone text unique,
  email text,
  avatar_url text,
  loyalty_points integer not null default 0,
  notif_order_updates boolean not null default true,
  notif_offers boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  house_no text not null,
  street text not null,
  landmark text,
  area text not null,
  pincode text not null,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_addresses_user on customer_addresses(user_id);

-- ---------- RESTAURANT & SETTINGS ----------
create table restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  brand_name text not null default 'ZESTO',
  tagline text not null default 'Good Food. Great Mood.',
  logo_url text,
  phone text not null,
  email text not null,
  address text not null,
  city text not null,
  pincode text not null,
  lat double precision not null,
  lng double precision not null,
  service_radius_km numeric(5,2) not null default 8.00,
  min_order_paise integer not null default 14900,
  delivery_fee_paise integer not null default 3500,
  free_delivery_above_paise integer not null default 49900,
  packaging_fee_paise integer not null default 1500,
  gst_rate_percent numeric(4,2) not null default 5.00,
  avg_prep_mins integer not null default 22,
  kitchen_capacity integer not null default 14,
  delivery_enabled boolean not null default true,
  pickup_enabled boolean not null default true,
  scheduled_orders_enabled boolean not null default true,
  table_booking_enabled boolean not null default true,
  orders_paused boolean not null default false,
  status_override restaurant_mode,
  status_note text,
  primary_color text not null default '#F23B2A',
  secondary_color text not null default '#FFC928',
  accent_color text not null default '#087F5B',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table business_hours (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  open_time time not null,
  close_time time not null,
  is_closed boolean not null default false,
  unique (restaurant_id, day_of_week)
);

-- ---------- MENU CATALOG ----------
create table food_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  accent_hex text not null default '#FFC928',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table food_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  category_id uuid not null references food_categories(id) on delete restrict,
  slug text not null unique,
  name text not null,
  short_description text not null,
  description text,
  image_url text not null,
  price_paise integer not null check (price_paise >= 0),
  discount_price_paise integer check (discount_price_paise is null or discount_price_paise <= price_paise),
  is_veg boolean not null default true,
  spice_level smallint not null default 1 check (spice_level between 0 and 3),
  prep_time_mins integer not null default 18,
  calories integer,
  serving_info text,
  allergens text[] not null default '{}',
  tags text[] not null default '{}',
  rating numeric(2,1) not null default 4.5,
  review_count integer not null default 0,
  in_stock boolean not null default true,
  is_active boolean not null default true,
  is_bestseller boolean not null default false,
  is_featured boolean not null default false,
  is_todays_special boolean not null default false,
  is_chef_pick boolean not null default false,
  is_combo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_food_category on food_items(category_id);
create index idx_food_active on food_items(is_active, in_stock);

create table food_variants (
  id uuid primary key default gen_random_uuid(),
  food_item_id uuid not null references food_items(id) on delete cascade,
  name text not null,
  price_delta_paise integer not null default 0,
  is_default boolean not null default false
);

create table food_addons (
  id uuid primary key default gen_random_uuid(),
  food_item_id uuid not null references food_items(id) on delete cascade,
  name text not null,
  price_paise integer not null check (price_paise >= 0),
  is_veg boolean not null default true
);

-- ---------- DELIVERY PARTNERS ----------
create table delivery_partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  name text not null,
  phone text not null unique,
  vehicle_number text not null,
  avatar_url text,
  is_online boolean not null default true,
  is_available boolean not null default true,
  rating numeric(2,1) not null default 4.8,
  completed_deliveries integer not null default 0,
  today_earnings_paise integer not null default 0,
  pending_cash_paise integer not null default 0,
  last_lat double precision,
  last_lng double precision,
  last_location_at timestamptz
);

-- ---------- COUPONS ----------
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null,
  discount_type text not null check (discount_type in ('percent', 'flat')),
  discount_value integer not null,
  min_order_paise integer not null default 0,
  max_discount_paise integer,
  usage_limit integer,
  used_count integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz
);

-- ---------- SMART TIME SLOTS ----------
create table booking_slots (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  slot_date date not null,
  start_time time not null,
  end_time time not null,
  max_delivery_orders integer not null default 8,
  booked_delivery_orders integer not null default 0,
  max_pickup_orders integer not null default 10,
  booked_pickup_orders integer not null default 0,
  is_blocked boolean not null default false,
  unique (restaurant_id, slot_date, start_time)
);

-- ---------- ORDERS & PAYMENTS ----------
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references profiles(id) on delete set null,
  restaurant_id uuid not null references restaurants(id),
  order_type order_type not null,
  status order_status not null default 'placed',
  slot_id uuid references booking_slots(id),
  slot_label text,
  customer_name text not null,
  customer_phone text not null,
  delivery_address_json jsonb,
  instructions text,
  subtotal_paise integer not null,
  discount_paise integer not null default 0,
  coupon_code text,
  packaging_fee_paise integer not null default 0,
  delivery_fee_paise integer not null default 0,
  tax_paise integer not null default 0,
  total_paise integer not null,
  payment_method payment_method not null,
  payment_status payment_status not null default 'pending',
  delivery_partner_id uuid references delivery_partners(id),
  delivery_otp char(4) not null,
  eta_minutes integer not null default 35,
  idempotency_key text unique,
  cancellation_reason text,
  cash_collected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_orders_status on orders(status, created_at desc);
create index idx_orders_user on orders(user_id, created_at desc);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  food_item_id uuid references food_items(id) on delete set null,
  food_name text not null,
  food_image text,
  is_veg boolean not null default true,
  variant_name text,
  addons_json jsonb not null default '[]',
  special_note text,
  unit_price_paise integer not null,
  quantity integer not null check (quantity > 0),
  line_total_paise integer not null
);

create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  note text,
  actor_role user_role not null,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null,
  provider_order_id text,
  provider_payment_id text unique,
  amount_paise integer not null,
  status payment_status not null,
  signature_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table delivery_issues (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  partner_id uuid not null references delivery_partners(id),
  issue_type text not null,
  notes text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- TABLE RESERVATIONS ----------
create table restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  label text not null,
  seats integer not null check (seats > 0),
  zone text not null check (zone in ('Indoor AC', 'Courtyard Garden', 'Window Booth', 'Family Lounge')),
  is_active boolean not null default true
);

create table table_reservations (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  user_id uuid references profiles(id) on delete set null,
  table_id uuid references restaurant_tables(id),
  customer_name text not null,
  customer_phone text not null,
  reservation_date date not null,
  time_slot text not null,
  guests integer not null check (guests between 1 and 20),
  seating_preference text not null,
  occasion text,
  notes text,
  status reservation_status not null default 'confirmed',
  created_at timestamptz not null default now()
);

-- ---------- REVIEWS, FAVOURITES, NOTIFICATIONS, AUDIT ----------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete set null,
  food_item_id uuid references food_items(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null,
  verified_purchase boolean not null default false,
  created_at timestamptz not null default now()
);

create table favourites (
  user_id uuid not null references profiles(id) on delete cascade,
  food_item_id uuid not null references food_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, food_item_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  audience text not null check (audience in ('customer', 'admin', 'delivery')),
  target_id text,
  title text not null,
  body text not null,
  order_id uuid references orders(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_name text not null,
  actor_role user_role not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------- ATOMIC SLOT RESERVATION RPC ----------
create or replace function reserve_booking_slot(p_slot_id uuid, p_kind text)
returns boolean language plpgsql security definer as $$
declare
  v_updated integer;
begin
  if p_kind = 'delivery' then
    update booking_slots
    set booked_delivery_orders = booked_delivery_orders + 1
    where id = p_slot_id
      and is_blocked = false
      and booked_delivery_orders < max_delivery_orders;
  else
    update booking_slots
    set booked_pickup_orders = booked_pickup_orders + 1
    where id = p_slot_id
      and is_blocked = false
      and booked_pickup_orders < max_pickup_orders;
  end if;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

-- ---------- ROW LEVEL SECURITY (RLS) ----------
alter table profiles enable row level security;
alter table customer_addresses enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table food_categories enable row level security;
alter table food_items enable row level security;
alter table restaurants enable row level security;
alter table table_reservations enable row level security;
alter table reviews enable row level security;
alter table favourites enable row level security;

create policy "Public read restaurant" on restaurants for select using (true);
create policy "Public read categories" on food_categories for select using (is_active = true);
create policy "Public read menu" on food_items for select using (is_active = true);
create policy "Public read reviews" on reviews for select using (true);
create policy "Own profile" on profiles for select using (auth.uid() = id);
create policy "Update own profile" on profiles for update using (auth.uid() = id);
create policy "Own addresses" on customer_addresses for all using (auth.uid() = user_id);
create policy "Own favourites" on favourites for all using (auth.uid() = user_id);
create policy "Customer read own orders" on orders for select using (auth.uid() = user_id);
create policy "Admin manage orders" on orders for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'manager', 'super_admin'))
);
create policy "Partner read assigned orders" on orders for select using (
  exists (
    select 1 from delivery_partners dp
    where dp.id = orders.delivery_partner_id and dp.user_id = auth.uid()
  )
);
