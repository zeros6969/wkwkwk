/// <reference lib="webworker" />
import { runJob, type Job } from "@/lib/engines/dispatch";

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = (e: MessageEvent<{ id: number; job: Job }>) => {
  const { id, job } = e.data;
  try {
    const result = runJob(job);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err instanceof Error ? err.message : "Computation failed." });
  }
};
