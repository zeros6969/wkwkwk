export type DataProvenance = "live" | "illustrative" | "user";

export interface PerpContext {
  coin: string;
  markPx: number;
  oraclePx: number;
  /** Hourly funding rate (decimal). */
  funding: number;
  /** Open interest in base units. */
  openInterest: number;
  prevDayPx: number;
  dayNtlVlm: number;
  premium: number | null;
}

export interface Candle {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface BookLevel {
  px: number;
  sz: number;
  n: number;
}

export interface MarketEnvelope<T> {
  source: string;
  endpoint: string;
  provenance: "live";
  fetchedAt: string;
  ageSeconds: number;
  cached: boolean;
  stale: boolean;
  warning?: string;
  data: T;
}

export interface MarketErrorBody {
  error: string;
  source: string;
  retryable: boolean;
}

/** Registry of data adapters: what is implemented and what is planned. */
export const DATA_ADAPTERS = [
  { id: "hyperliquid", name: "Hyperliquid public info API", kind: "Perpetual markets", status: "implemented", detail: "Asset contexts, funding, open interest, daily candles and L2 book via POST /info. No key required." },
  { id: "dex", name: "Decentralized exchange pools", kind: "AMM liquidity", status: "planned", detail: "Pool reserves and fee tiers read directly from contracts through RPC." },
  { id: "lending", name: "Lending protocols", kind: "Collateral & debt", status: "planned", detail: "Market utilisation, collateral factors and liquidation thresholds for the Contagion Engine." },
  { id: "rpc", name: "Blockchain RPC endpoints", kind: "On-chain state", status: "planned", detail: "Configurable JSON-RPC providers, server-side keys, per-provider rate limits." },
  { id: "public", name: "Public market data APIs", kind: "Reference prices", status: "planned", detail: "Cross-venue reference pricing for normalisation and sanity checks." },
] as const;
