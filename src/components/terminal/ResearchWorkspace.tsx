"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { download, downloadJson, stamp } from "@/lib/export";
import { deleteConfig, importConfigs, listConfigs, readNotes, STORAGE_EVENT, writeNotes, type SavedConfig } from "@/lib/storage";
import { Empty, ErrorBanner, Panel, PENDING_KEY, WorkspaceHeader } from "./ui";

const TEMPLATE = `# Working note

## Question
What am I trying to learn?

## Configuration
Workspace, inputs, seed.

## Observations
-

## Caveats
Which model assumptions could change the conclusion?
`;

export default function ResearchWorkspace() {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [configs, setConfigs] = useState<SavedConfig[]>([]);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const loaded = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNotes(readNotes());
    loaded.current = true;
    const load = () => setConfigs(listConfigs());
    load();
    window.addEventListener(STORAGE_EVENT, load);
    return () => window.removeEventListener(STORAGE_EVENT, load);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      if (writeNotes(notes)) setSavedAt(new Date().toISOString().slice(11, 19));
    }, 500);
    return () => clearTimeout(t);
  }, [notes]);

  const words = notes.trim() ? notes.trim().split(/\s+/).length : 0;
  const shown = filter === "all" ? configs : configs.filter((c) => c.workspace === filter);

  const onImport = async (f: File) => {
    try {
      if (f.size > 2_000_000) throw new Error("File is larger than 2 MB.");
      const data = JSON.parse(await f.text());
      const r = importConfigs(Array.isArray(data) ? data : data?.configs);
      setImportMsg(r.ok ? { ok: true, text: `Imported ${r.count} new configuration${r.count === 1 ? "" : "s"}.` } : { ok: false, text: r.error });
    } catch (e) {
      setImportMsg({ ok: false, text: e instanceof Error && e.message.includes("2 MB") ? e.message : "File is not valid JSON." });
    }
  };

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="RWS · Research Workspace"
        title="Research workspace"
        description="Working notes and every saved configuration in one place. Everything here is stored only in this browser."
      />
      <div className="grid gap-5 2xl:grid-cols-2">
        <Panel
          title="Working notes"
          code="N1"
          actions={
            <>
              <span className="num text-[10.5px] text-muted">
                {words} words{savedAt ? ` · saved ${savedAt}` : ""}
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNotes((n) => (n.trim() ? `${n}\n\n${TEMPLATE}` : TEMPLATE))}>
                Insert template
              </button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!notes.trim()} onClick={() => download(`qorvant-notes-${stamp()}.md`, notes, "text/markdown")}>
                Export .md
              </button>
            </>
          }
        >
          <label htmlFor="notes" className="sr-only">
            Working notes
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write hypotheses, observations and caveats. Markdown is fine. Notes autosave locally."
            className="h-[460px] w-full resize-y border border-line bg-ink p-3 font-mono text-[13px] leading-relaxed text-fg focus:border-accent focus:outline-none"
          />
        </Panel>

        <Panel
          title="Saved configurations"
          code="C1"
          actions={
            <>
              <select aria-label="Filter by workspace" className="field h-8 w-36" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All workspaces</option>
                {["probability", "liquidity", "contagion", "portfolio", "optimization"].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!configs.length} onClick={() => downloadJson(`qorvant-configs-${stamp()}.json`, configs)}>
                Export all
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
                Import
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Import configurations file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onImport(f);
                  e.target.value = "";
                }}
              />
            </>
          }
          bodyClass="p-0"
        >
          {importMsg && (importMsg.ok ? <p className="border-b border-line px-3 py-2 text-[12px] text-accent">{importMsg.text}</p> : <div className="p-3"><ErrorBanner title="Import failed" messages={[importMsg.text]} /></div>)}
          {shown.length === 0 ? (
            <div className="p-4">
              <Empty title="No saved configurations">Use “Save config” in any computational workspace. Saved items appear here and can be exported as JSON.</Empty>
            </div>
          ) : (
            <ul className="max-h-[480px] overflow-y-auto">
              {shown.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 border-b border-line-2 px-3 py-2.5 last:border-0">
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px]">{c.name}</div>
                    <div className="num text-[10.5px] text-muted">
                      {c.workspace} · {c.createdAt.slice(0, 16).replace("T", " ")}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        try {
                          window.sessionStorage.setItem(PENDING_KEY, c.id);
                        } catch {
                          /* ignore */
                        }
                        router.push(`/terminal/${c.workspace}`);
                      }}
                    >
                      Open
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm hover:text-danger" onClick={() => deleteConfig(c.id)} aria-label={`Delete ${c.name}`}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Research agents" code="A0" actions={<span className="tag">○ Planned</span>}>
        <p className="max-w-[80ch] text-[13.5px] leading-relaxed text-[#c3c7ba]">
          Autonomous research agents — hypothesis generation, anomaly detection, automated reports — are designed but not built. When implemented they will call only documented engines, log every input and seed they use, and write their output into this workspace for review.
          See the <a href="/docs/sdk-architecture" className="text-accent link-u">SDK architecture</a>.
        </p>
      </Panel>
    </div>
  );
}
