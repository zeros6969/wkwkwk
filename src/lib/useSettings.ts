"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, readSettings, STORAGE_EVENT, type TerminalSettings } from "./storage";

export function useSettings(): TerminalSettings {
  const [s, setS] = useState<TerminalSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    const load = () => setS(readSettings());
    load();
    window.addEventListener(STORAGE_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(STORAGE_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return s;
}
