import { buildAtlas } from "@/lib/engines/atlas";
import { cached } from "@/lib/market/cache";
import { fetchPerpContexts, HL_SOURCE } from "@/lib/market/hyperliquid";
import { envelope, failure, limited, MAX_STALE_MS, TTL_MS } from "@/lib/market/respond";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const blocked = limited(req);
  if (blocked) return blocked;
  try {
    const r = await cached("atlas:snapshot", TTL_MS, MAX_STALE_MS, async () => buildAtlas(await fetchPerpContexts(), { minVolumeUsd: 100_000 }));
    return envelope(r, HL_SOURCE);
  } catch (e) {
    return failure(e, HL_SOURCE);
  }
}
