"use client";

import { useEffect, useState } from "react";
import { clearAll, DEFAULT_SETTINGS, listConfigs, readSettings, writeSettings, type TerminalSettings } from "@/lib/storage";
import { ErrorBanner, NumberField, Panel, WorkspaceHeader } from "./ui";

export default function SettingsWorkspace() {
  const [s, setS] = useState<TerminalSettings>(DEFAULT_SETTINGS);
  const [seedStr, setSeedStr] = useState(String(DEFAULT_SETTINGS.defaultSeed));
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [health, setHealth] = useState<string>("checking…");

  useEffect(() => {
    const cur = readSettings();
    setS(cur);
    setSeedStr(String(cur.defaultSeed));
    setCount(listConfigs().length);
    fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { status: string; time: string }) => setHealth(`${j.status} · ${j.time.slice(11, 19)} UTC`))
      .catch(() => setHealth("unreachable"));
  }, []);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2500);
    return () => clearTimeout(t);
  }, [msg]);

  const save = (next: TerminalSettings) => {
    setS(next);
    if (writeSettings(next)) {
      setMsg("Settings saved.");
      setErr(null);
    } else setErr("Could not write to local storage.");
  };

  const seedNum = Number(seedStr);
  const seedErr = !Number.isInteger(seedNum) || seedNum < 0 || seedNum > 4294967295 ? "Seed must be an integer between 0 and 4,294,967,295." : undefined;

  return (
    <div className="space-y-5">
      <WorkspaceHeader code="SET · Settings" title="Settings" description="Terminal preferences. Stored in this browser only." right={msg ? <span role="status" className="num text-[12px] text-accent">{msg}</span> : null} />
      {err && <ErrorBanner messages={[err]} />}
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Computation" code="S1">
          <div className="space-y-4">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <NumberField label="Default random seed" value={seedStr} onChange={setSeedStr} step={1} error={seedErr} hint="Used by new Probability runs; each workspace also has its own seed field." />
              </div>
              <button type="button" className="btn btn-ghost btn-sm mb-[18px]" disabled={!!seedErr} onClick={() => save({ ...s, defaultSeed: seedNum })}>
                Apply
              </button>
            </div>
            <fieldset>
              <legend className="label">Displayed decimals</legend>
              <div className="mt-2 flex gap-2">
                {[1, 2, 3, 4].map((dd) => (
                  <button key={dd} type="button" aria-pressed={s.decimals === dd} className={`btn btn-sm ${s.decimals === dd ? "btn-primary" : "btn-ghost"}`} onClick={() => save({ ...s, decimals: dd })}>
                    {dd}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </Panel>
        <Panel title="Data & motion" code="S2">
          <div className="space-y-4">
            <Toggle label="Live market data" description="Allow the Market Intelligence workspace to request public market data through the Qorvant API." checked={s.liveData} onChange={(v) => save({ ...s, liveData: v })} />
            <Toggle label="Reduce motion" description="Skip animated propagation playback. The OS-level reduced-motion preference is always respected." checked={s.reduceMotion} onChange={(v) => save({ ...s, reduceMotion: v })} />
            <div className="num border-t border-line pt-3 text-[11.5px] text-muted">API health: {health}</div>
          </div>
        </Panel>
        <Panel title="Local data" code="S3" className="xl:col-span-2">
          <p className="text-[13px] text-[#c3c7ba]">
            {count} saved configuration{count === 1 ? "" : "s"}, working notes and these settings are stored in localStorage on this device. Nothing is sent to a server.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {confirm ? (
              <>
                <button
                  type="button"
                  className="btn btn-sm border-danger text-danger hover:bg-danger/10"
                  onClick={() => {
                    if (clearAll()) {
                      setS(DEFAULT_SETTINGS);
                      setSeedStr(String(DEFAULT_SETTINGS.defaultSeed));
                      setCount(0);
                      setMsg("Local data cleared.");
                    } else setErr("Could not clear local storage.");
                    setConfirm(false);
                  }}
                >
                  Confirm: delete everything
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(true)}>
                Clear all local data
              </button>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Toggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-[14px]">{label}</div>
        <div className="mt-0.5 text-[12px] text-muted">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-5 w-10 shrink-0 border transition-colors ${checked ? "border-accent bg-accent/20" : "border-line bg-ink"}`}
      >
        <span className={`absolute top-[3px] h-3 w-3 transition-all ${checked ? "left-[23px] bg-accent" : "left-[3px] bg-muted"}`} />
      </button>
    </div>
  );
}
