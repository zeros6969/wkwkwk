import { NextResponse } from "next/server";
import { cached } from "@/lib/market/cache";
import { fetchBook, HL_SOURCE } from "@/lib/market/hyperliquid";
import { envelope, failure, limited, MAX_STALE_MS } from "@/lib/market/respond";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const blocked = limited(req);
  if (blocked) return blocked;
  const coin = (new URL(req.url).searchParams.get("coin") ?? "").toUpperCase();
  if (!/^[A-Z0-9]{1,15}$/.test(coin)) return NextResponse.json({ error: "coin must be an alphanumeric symbol.", source: "qorvant", retryable: false }, { status: 400 });
  try {
    const r = await cached(`hl:book:${coin}`, 10_000, MAX_STALE_MS / 3, () => fetchBook(coin));
    return envelope(r, HL_SOURCE, "POST /info {type: l2Book}");
  } catch (e) {
    return failure(e, HL_SOURCE);
  }
}
