"use client";

import { useState } from "react";
import { site } from "@/lib/site";

/** The official contract address, or an explicit "not yet" when none is configured. */
export function ContractLine() {
  const [copied, setCopied] = useState(false);
  if (!site.contract) {
    return (
      <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="label">Contract</span>
        <span className="num text-sm text-muted">Not deployed yet. Published here at launch.</span>
      </div>
    );
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.contract!);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable: the address is still selectable */
    }
  };
  return (
    <div className="panel flex flex-wrap items-center gap-3 px-4 py-3">
      <span className="label">Contract · {site.network}</span>
      <code className="num min-w-0 flex-1 select-all break-all text-sm">{site.contract}</code>
      <button type="button" onClick={copy} className="btn btn-ghost btn-sm">
        {copied ? "Copied" : "Copy"}
      </button>
      {site.explorerTokenUrl && (
        <a href={site.explorerTokenUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
          Explorer ↗
        </a>
      )}
    </div>
  );
}
