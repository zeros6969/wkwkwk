"use client";

import { useEffect, useId, useRef, useState } from "react";
import { downloadCsv, downloadJson, stamp } from "@/lib/export";
import { deleteConfig, listConfigs, saveConfig, STORAGE_EVENT, type SavedConfig, type WorkspaceId } from "@/lib/storage";

export function Panel({ title, code, actions, children, className = "", bodyClass = "p-4" }: { title: string; code?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={`border border-line bg-ink ${className}`} aria-label={title}>
      <header className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-b border-line bg-ink-2 px-3 py-1.5">
        <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-fg">
          {code && <span className="text-muted">{code}</span>}
          {title}
        </h2>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  unit,
  hint,
  error,
  step = "any",
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  hint?: string;
  error?: string;
  step?: number | "any";
  min?: number;
  max?: number;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label flex items-baseline justify-between gap-2">
        <span className="normal-case tracking-[0.02em]">{label}</span>
        {unit && <span className="text-[10px] normal-case tracking-normal text-line">{unit}</span>}
      </label>
      <input
        id={id}
        className="field mt-1"
        type="number"
        inputMode="decimal"
        value={value}
        step={step}
        min={min}
        max={max}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-d` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {(error || hint) && (
        <p id={`${id}-d`} className={`mt-1 text-[11px] leading-snug ${error ? "text-danger" : "text-muted"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function SelectField<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label normal-case tracking-[0.02em]">
        {label}
      </label>
      <select id={id} className="field mt-1 cursor-pointer" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function RangeField({ label, value, onChange, min, max, step, format }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="label normal-case tracking-[0.02em]">
          {label}
        </label>
        <span className="num text-[12px] text-accent">{format(value)}</span>
      </div>
      <input id={id} type="range" className="range mt-1" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function Metric({ label, value, sub, tone = "default", large = false }: { label: string; value: string; sub?: string; tone?: "default" | "accent" | "danger" | "warn"; large?: boolean }) {
  const color = tone === "accent" ? "text-accent" : tone === "danger" ? "text-danger" : tone === "warn" ? "text-warn" : "text-fg";
  return (
    <div className="bg-ink px-3 py-3">
      <div className="label text-[10px] normal-case tracking-[0.04em]">{label}</div>
      <div className={`num mt-1 ${large ? "text-[22px]" : "text-[16px]"} leading-tight ${color}`}>{value}</div>
      {sub && <div className="num mt-0.5 text-[10.5px] text-muted">{sub}</div>}
    </div>
  );
}

export function MetricGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 2 | 3 | 4 | 6 }) {
  const c = { 2: "grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4", 6: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6" }[cols];
  return <div className={`grid gap-px border border-line bg-line ${c}`}>{children}</div>;
}

export function ErrorBanner({ title = "Input error", messages }: { title?: string; messages: string[] }) {
  if (!messages.length) return null;
  return (
    <div role="alert" className="border border-danger/50 bg-danger/5 px-4 py-3">
      <div className="label text-danger">{title}</div>
      <ul className="mt-1 space-y-0.5 text-[13px] text-[#f0c4b9]">
        {messages.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  );
}

export function Loading({ label = "Computing" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 px-1 py-2" role="status" aria-live="polite">
      <span className="relative block h-px w-16 overflow-hidden bg-line">
        <span className="absolute inset-y-0 left-0 w-1/3 animate-[qload_1s_ease-in-out_infinite] bg-accent" />
      </span>
      <span className="label">{label}…</span>
      <style>{`@keyframes qload{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}</style>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center border border-dashed border-line px-6 py-10 text-center">
      <div className="label">{title}</div>
      {children && <div className="mt-2 max-w-[48ch] text-[13px] text-muted">{children}</div>}
    </div>
  );
}

export function Provenance({ kind, detail }: { kind: "live" | "stale" | "illustrative" | "user"; detail?: string }) {
  const cls = kind === "live" ? "tag tag-live" : kind === "stale" ? "tag tag-warn" : "tag";
  const text = { live: "Live data", stale: "Stale data", illustrative: "Illustrative dataset", user: "User inputs" }[kind];
  return (
    <span className={cls} title={detail}>
      {kind === "live" ? "●" : kind === "stale" ? "◐" : "○"} {text}
    </span>
  );
}

export function Assumptions({ items }: { items: React.ReactNode[] }) {
  return (
    <details className="group border border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between bg-ink-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em]">
        Mathematical assumptions
        <span className="text-muted group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <ul className="space-y-2 px-4 py-3 text-[13px] leading-relaxed text-[#c3c7ba]">
        {items.map((it, i) => (
          <li key={i} className="grid grid-cols-[1.25rem_1fr]">
            <span className="num text-[10px] leading-[1.9] text-muted">{i + 1}</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export const PENDING_KEY = "qorvant.pendingLoad";

export interface ExportSpec {
  csv?: () => { name: string; rows: Record<string, unknown>[] };
  json?: () => { name: string; data: unknown };
}

/** Save / load / export / reset controls shared by every computational workspace. */
export function WorkspaceToolbar<T>({
  workspace,
  params,
  onLoad,
  onReset,
  exports,
  canExport,
}: {
  workspace: WorkspaceId;
  params: T;
  onLoad: (p: T) => void;
  onReset: () => void;
  exports: ExportSpec;
  canExport: boolean;
}) {
  const [configs, setConfigs] = useState<SavedConfig[]>([]);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [openList, setOpenList] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => setConfigs(listConfigs(workspace));
    load();
    // Hand-off from the Research Workspace: open a saved configuration in its workspace.
    try {
      const pending = window.sessionStorage.getItem(PENDING_KEY);
      if (pending) {
        const cfg = listConfigs(workspace).find((c) => c.id === pending);
        if (cfg) {
          window.sessionStorage.removeItem(PENDING_KEY);
          onLoad(cfg.params as T);
          setMsg({ tone: "ok", text: `Loaded “${cfg.name}”.` });
        }
      }
    } catch {
      /* sessionStorage unavailable */
    }
    window.addEventListener(STORAGE_EVENT, load);
    return () => window.removeEventListener(STORAGE_EVENT, load);
  }, [workspace]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    if (!openList) return;
    const onDoc = (e: MouseEvent) => {
      if (listRef.current && !listRef.current.contains(e.target as Node)) setOpenList(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenList(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [openList]);

  const doSave = () => {
    const r = saveConfig(workspace, name, params);
    if (r.ok) {
      setMsg({ tone: "ok", text: `Saved “${r.config.name}”.` });
      setSaving(false);
      setName("");
    } else setMsg({ tone: "err", text: r.error });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {saving ? (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            doSave();
          }}
        >
          <label htmlFor={`save-${workspace}`} className="sr-only">
            Configuration name
          </label>
          <input id={`save-${workspace}`} autoFocus className="field h-8 w-44" placeholder="Configuration name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-primary btn-sm">
            Save
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSaving(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSaving(true)}>
          Save config
        </button>
      )}
      <div className="relative" ref={listRef}>
        <button type="button" className="btn btn-ghost btn-sm" aria-expanded={openList} aria-haspopup="true" onClick={() => setOpenList((v) => !v)}>
          Load <span className="num text-muted">({configs.length})</span>
        </button>
        {openList && (
          <div className="absolute left-0 top-9 z-30 w-72 border border-line bg-ink-2 shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
            {configs.length === 0 ? (
              <p className="px-3 py-3 text-[12px] text-muted">No saved configurations for this workspace yet.</p>
            ) : (
              <ul className="max-h-72 overflow-y-auto">
                {configs.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 border-b border-line-2 px-3 py-2 last:border-0">
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        onLoad(c.params as T);
                        setOpenList(false);
                        setMsg({ tone: "ok", text: `Loaded “${c.name}”.` });
                      }}
                    >
                      <div className="truncate text-[13px] text-fg">{c.name}</div>
                      <div className="num text-[10px] text-muted">{c.createdAt.slice(0, 16).replace("T", " ")}</div>
                    </button>
                    <button type="button" aria-label={`Delete ${c.name}`} className="px-1 text-muted hover:text-danger" onClick={() => deleteConfig(c.id)}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />
      {exports.csv && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={!canExport}
          onClick={() => {
            const e = exports.csv!();
            downloadCsv(`qorvant-${e.name}-${stamp()}.csv`, e.rows);
          }}
        >
          CSV
        </button>
      )}
      {exports.json && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={!canExport}
          onClick={() => {
            const e = exports.json!();
            downloadJson(`qorvant-${e.name}-${stamp()}.json`, e.data);
          }}
        >
          JSON
        </button>
      )}
      <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
        Reset
      </button>
      {msg && (
        <span role="status" className={`num text-[11px] ${msg.tone === "ok" ? "text-accent" : "text-danger"}`}>
          {msg.text}
        </span>
      )}
    </div>
  );
}

export function WorkspaceHeader({ code, title, description, right }: { code: string; title: string; description: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-5 xl:flex-row xl:items-end xl:justify-between">
      <div>
        <div className="label text-accent">{code}</div>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.25rem)] font-light leading-none tracking-[-0.02em]">{title}</h1>
        <p className="mt-2 max-w-[70ch] text-[13.5px] text-muted">{description}</p>
      </div>
      {right}
    </div>
  );
}

/** Parse numeric string form values; returns NaN for blanks. */
export function parseForm<K extends string>(form: Record<K, string>): Record<K, number> {
  const out = {} as Record<K, number>;
  for (const k in form) out[k] = form[k].trim() === "" ? NaN : Number(form[k]);
  return out;
}

export function toForm<K extends string>(values: Record<K, number>): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k in values) out[k] = String(values[k]);
  return out;
}
