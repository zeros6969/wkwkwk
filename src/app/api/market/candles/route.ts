import { NextResponse } from "next/server";
import { z } from "zod";
import { cached } from "@/lib/market/cache";
import { fetchDailyCandles, HL_SOURCE } from "@/lib/market/hyperliquid";
import { envelope, failure, limited, MAX_STALE_MS } from "@/lib/market/respond";

export const dynamic = "force-dynamic";

const query = z.object({
  coins: z
    .string()
    .regex(/^[A-Za-z0-9]{1,15}(,[A-Za-z0-9]{1,15}){0,5}$/, "coins must be 1–6 comma-separated symbols")
    .transform((s) => s.split(",").map((c) => c.toUpperCase())),
  days: z.coerce.number().int().min(14).max(365).default(120),
});

export async function GET(req: Request) {
  const blocked = limited(req);
  if (blocked) return blocked;
  const url = new URL(req.url);
  const parsed = query.safeParse({ coins: url.searchParams.get("coins") ?? "", days: url.searchParams.get("days") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid query.", source: "qorvant", retryable: false }, { status: 400 });
  const { coins, days } = parsed.data;
  try {
    const r = await cached(`hl:candles:${coins.join(",")}:${days}`, 10 * 60_000, 6 * 3600_000, async () => {
      const out: Record<string, Awaited<ReturnType<typeof fetchDailyCandles>>> = {};
      for (const c of coins) out[c] = await fetchDailyCandles(c, days);
      return out;
    });
    return envelope(r, HL_SOURCE, "POST /info {type: candleSnapshot, interval: 1d}");
  } catch (e) {
    return failure(e, HL_SOURCE);
  }
}
