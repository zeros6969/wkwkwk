"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { runJob, type Job, type JobResult } from "./engines/dispatch";

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

/**
 * Runs heavy jobs in a dedicated Web Worker, falling back to the main thread
 * when workers are unavailable. Only the latest request per hook instance is
 * delivered, so rapid input changes never render stale results.
 */
export function useCompute<K extends Job["kind"]>(kind: K) {
  const workerRef = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, Pending>());
  const seq = useRef(0);
  const latest = useRef(0);
  const [mode, setMode] = useState<"worker" | "main">("main");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JobResult<K> | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);

  useEffect(() => {
    let w: Worker | null = null;
    const map = pending.current;
    try {
      w = new Worker(new URL("../workers/compute.worker.ts", import.meta.url), { type: "module" });
      w.onmessage = (e: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
        const p = map.get(e.data.id);
        if (!p) return;
        map.delete(e.data.id);
        if (e.data.ok) p.resolve(e.data.result);
        else p.reject(new Error(e.data.error));
      };
      w.onerror = () => {
        for (const [, p] of map) p.reject(new Error("Worker failed."));
        map.clear();
        workerRef.current = null;
        setMode("main");
      };
      workerRef.current = w;
      setMode("worker");
    } catch {
      workerRef.current = null;
    }
    return () => {
      w?.terminate();
      workerRef.current = null;
      map.clear();
    };
  }, []);

  const run = useCallback(
    async (params: Extract<Job, { kind: K }>["params"]) => {
      const id = ++seq.current;
      latest.current = id;
      setLoading(true);
      setError(null);
      const t0 = performance.now();
      const job = { kind, params } as Job;
      try {
        let out: unknown;
        const w = workerRef.current;
        if (w) {
          out = await new Promise((resolve, reject) => {
            pending.current.set(id, { resolve, reject });
            w.postMessage({ id, job });
          });
        } else {
          await new Promise((r) => setTimeout(r, 0));
          out = runJob(job);
        }
        if (id !== latest.current) return;
        setResult(out as JobResult<K>);
        setElapsed(performance.now() - t0);
      } catch (e) {
        if (id !== latest.current) return;
        setError(e instanceof Error ? e.message : "Computation failed.");
      } finally {
        if (id === latest.current) setLoading(false);
      }
    },
    [kind],
  );

  return { run, result, loading, error, elapsed, mode, setResult };
}
