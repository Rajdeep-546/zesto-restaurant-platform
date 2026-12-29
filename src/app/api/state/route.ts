import { NextResponse } from "next/server";
import { calculateKitchenWorkload, getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const workload = calculateKitchenWorkload(db);
  return NextResponse.json(
    { ...db, workload },
    { headers: { "Cache-Control": "no-store" } }
  );
}
