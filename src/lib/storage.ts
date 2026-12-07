/** Saved research configurations in localStorage. Never throws. */

export type WorkspaceId = "probability" | "liquidity" | "contagion" | "portfolio" | "optimization";

export interface SavedConfig<T = unknown> {
  id: string;
  workspace: WorkspaceId;
  name: string;
  createdAt: string;
  version: 1;
  params: T;
}

const KEY = "qorvant.configs.v1";
const NOTES_KEY = "qorvant.notes.v1";
const SETTINGS_KEY = "qorvant.settings.v1";
export const STORAGE_EVENT = "qorvant:storage";

function hasStorage(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
}

function emit() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function listConfigs(workspace?: WorkspaceId): SavedConfig[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const all = raw ? (JSON.parse(raw) as SavedConfig[]) : [];
    if (!Array.isArray(all)) return [];
    return workspace ? all.filter((c) => c.workspace === workspace) : all;
  } catch {
    return [];
  }
}

function writeAll(all: SavedConfig[]): { ok: true } | { ok: false; error: string } {
  if (!hasStorage()) return { ok: false, error: "Local storage is unavailable in this browser." };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
    emit();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "QuotaExceededError" ? "Local storage is full." : "Could not write to local storage." };
  }
}

export function saveConfig<T>(workspace: WorkspaceId, name: string, params: T) {
  const cfg: SavedConfig<T> = {
    id: `${workspace}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    workspace,
    name: name.trim() || `${workspace} ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
    createdAt: new Date().toISOString(),
    version: 1,
    params,
  };
  const res = writeAll([cfg as SavedConfig, ...listConfigs()]);
  return res.ok ? { ok: true as const, config: cfg } : res;
}

export function deleteConfig(id: string) {
  return writeAll(listConfigs().filter((c) => c.id !== id));
}

export function importConfigs(items: unknown): { ok: true; count: number } | { ok: false; error: string } {
  const valid = ["probability", "liquidity", "contagion", "portfolio", "optimization"];
  if (!Array.isArray(items)) return { ok: false, error: "Expected a JSON array of configurations." };
  const clean = items.filter(
    (c): c is SavedConfig =>
      !!c && typeof c === "object" && typeof (c as SavedConfig).id === "string" && valid.includes((c as SavedConfig).workspace) && typeof (c as SavedConfig).name === "string" && "params" in (c as object),
  );
  if (!clean.length) return { ok: false, error: "No valid configurations found in file." };
  const existing = listConfigs();
  const ids = new Set(existing.map((c) => c.id));
  const merged = [...clean.filter((c) => !ids.has(c.id)), ...existing];
  const res = writeAll(merged);
  return res.ok ? { ok: true, count: merged.length - existing.length } : res;
}

export function readNotes(): string {
  if (!hasStorage()) return "";
  try {
    return window.localStorage.getItem(NOTES_KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeNotes(text: string): boolean {
  if (!hasStorage()) return false;
  try {
    window.localStorage.setItem(NOTES_KEY, text);
    return true;
  } catch {
    return false;
  }
}

export interface TerminalSettings {
  defaultSeed: number;
  decimals: number;
  liveData: boolean;
  reduceMotion: boolean;
}

export const DEFAULT_SETTINGS: TerminalSettings = { defaultSeed: 20260101, decimals: 2, liveData: true, reduceMotion: false };

export function readSettings(): TerminalSettings {
  if (!hasStorage()) return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<TerminalSettings>) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function writeSettings(s: TerminalSettings): boolean {
  if (!hasStorage()) return false;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    emit();
    return true;
  } catch {
    return false;
  }
}

export function clearAll(): boolean {
  if (!hasStorage()) return false;
  try {
    [KEY, NOTES_KEY, SETTINGS_KEY].forEach((k) => window.localStorage.removeItem(k));
    emit();
    return true;
  } catch {
    return false;
  }
}
