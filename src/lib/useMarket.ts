"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MarketEnvelope, MarketErrorBody } from "./market/types";

export type FetchState<T> =
  | { status: "idle" }
  | { status: "loading"; previous?: MarketEnvelope<T> }
  | { status: "ok"; data: MarketEnvelope<T>; receivedAt: number }
  | { status: "error"; error: string; httpStatus?: number; previous?: MarketEnvelope<T> };

/** Fetches a market route. Never fabricates data: failures surface as errors. */
export function useMarket<T>(url: string | null) {
  const [state, setState] = useState<FetchState<T>>({ status: "idle" });
  const ctrl = useRef<AbortController | null>(null);
  const last = useRef<MarketEnvelope<T> | undefined>(undefined);

  const load = useCallback(async () => {
    if (!url) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState({ status: "loading", previous: last.current });
    try {
      const res = await fetch(url, { signal: c.signal, cache: "no-store" });
      const body = (await res.json().catch(() => null)) as MarketEnvelope<T> | MarketErrorBody | null;
      if (!res.ok || !body || "error" in body) {
        const msg = body && "error" in body ? body.error : `Request failed with HTTP ${res.status}.`;
        setState({ status: "error", error: msg, httpStatus: res.status, previous: last.current });
        return;
      }
      last.current = body;
      setState({ status: "ok", data: body, receivedAt: Date.now() });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setState({ status: "error", error: "Network error: the Qorvant API could not be reached.", previous: last.current });
    }
  }, [url]);

  useEffect(() => {
    if (url) void load();
    else setState({ status: "idle" });
    return () => ctrl.current?.abort();
  }, [url, load]);

  return { state, reload: load };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
