import { NextResponse } from "next/server";
import { DATA_ADAPTERS } from "@/lib/market/types";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    status: "ok",
    time: new Date().toISOString(),
    engines: ["probability", "liquidity", "contagion", "portfolio", "optimization", "qubo"],
    adapters: DATA_ADAPTERS.map(({ id, status }) => ({ id, status })),
  });
}
