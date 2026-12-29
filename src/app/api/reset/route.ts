import { NextResponse } from "next/server";
import { resetDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function POST() {
  const state = resetDb();
  return NextResponse.json({ ok: true, updatedAt: state.updatedAt });
}
