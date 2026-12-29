import { NextRequest, NextResponse } from "next/server";
import { addAuditLog, commitDb, getDb } from "@/lib/server/db";
import { generateId, safeSlug } from "@/lib/utils";
import type { FoodItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const category = db.categories.find((c) => c.id === body.categoryId || c.slug === body.categorySlug) ?? db.categories[0];

  const newItem: FoodItem = {
    id: generateId("item"),
    categoryId: category.id,
    categorySlug: category.slug,
    slug: safeSlug(body.name || "chef-dish") + "-" + Date.now().toString(36).slice(-3),
    name: String(body.name || "New Dish").trim(),
    shortDescription: String(body.shortDescription || "Freshly crafted by our kitchen team.").trim(),
    description: String(body.description || body.shortDescription || "Freshly crafted to order.").trim(),
    imageUrl: String(body.imageUrl || category.imageUrl),
    pricePaise: Math.max(100, Number(body.pricePaise || 19900)),
    discountPricePaise: body.discountPricePaise ? Number(body.discountPricePaise) : undefined,
    isVeg: Boolean(body.isVeg),
    spiceLevel: (Math.min(3, Math.max(0, Number(body.spiceLevel ?? 1))) as 0 | 1 | 2 | 3),
    prepTimeMins: Math.max(5, Number(body.prepTimeMins || 15)),
    calories: Number(body.calories || 420),
    servingInfo: String(body.servingInfo || "Serves 1"),
    allergens: Array.isArray(body.allergens) ? body.allergens : [],
    tags: Array.isArray(body.tags) ? body.tags : ["New"],
    rating: 4.7,
    reviewCount: 0,
    inStock: body.inStock !== false,
    isActive: true,
    isBestseller: Boolean(body.isBestseller),
    isTodaysSpecial: Boolean(body.isTodaysSpecial),
    isChefPick: Boolean(body.isChefPick),
    variants: [{ id: "v_std", name: "Regular", priceDeltaPaise: 0, isDefault: true }],
    addons: [],
  };

  db.menu.unshift(newItem);
  addAuditLog("Restaurant Admin", "manager", "MENU_ADDED", `Added dish "${newItem.name}" at ₹${Math.round(newItem.pricePaise / 100)}.`);
  commitDb("menu_updated", { itemId: newItem.id });
  return NextResponse.json({ item: newItem }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = await req.json();
  const item = db.menu.find((m) => m.id === body.id);
  if (!item) {
    return NextResponse.json({ error: "Dish not found." }, { status: 404 });
  }

  const updatable = [
    "name",
    "shortDescription",
    "pricePaise",
    "discountPricePaise",
    "inStock",
    "isActive",
    "isBestseller",
    "isTodaysSpecial",
    "isChefPick",
    "prepTimeMins",
    "spiceLevel",
    "isVeg",
  ] as const;

  const target = item as unknown as Record<string, unknown>;
  for (const k of updatable) {
    if (k in body) target[k] = body[k];
  }

  addAuditLog("Restaurant Admin", "manager", "MENU_UPDATED", `Updated dish "${item.name}" (inStock: ${item.inStock}).`);
  commitDb("menu_updated", { itemId: item.id });
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const idx = db.menu.findIndex((m) => m.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Dish not found." }, { status: 404 });
  }
  const [removed] = db.menu.splice(idx, 1);
  addAuditLog("Restaurant Admin", "manager", "MENU_DELETED", `Removed dish "${removed.name}".`);
  commitDb("menu_updated", { itemId: id });
  return NextResponse.json({ ok: true });
}
