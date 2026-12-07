import Link from "next/link";
import { WORKSPACES } from "@/lib/workspaces";
import { MODULES } from "@/lib/content/modules";
import { StatusTag } from "@/components/Section";

export default function TerminalOverview() {
  const status: Record<string, "available" | "partial" | "planned"> = {
    probability: "available",
    liquidity: "available",
    contagion: "available",
    portfolio: "available",
    optimization: "available",
    market: "partial",
    workspace: "available",
    settings: "available",
  };
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <div className="label text-accent">OVR · Overview</div>
        <h1 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.75rem)] font-light leading-none tracking-[-0.02em]">Research Terminal</h1>
        <p className="mt-3 max-w-[72ch] text-[14px] leading-relaxed text-muted">
          Each workspace computes in your browser from the inputs you set. Monte Carlo runs are seeded and reproducible; heavy work runs in a Web Worker. Defaults are illustrative
          examples — they are not market estimates.
        </p>
      </div>

      <div className="grid gap-px border border-line bg-line md:grid-cols-2 2xl:grid-cols-4">
        {WORKSPACES.map((w) => (
          <Link key={w.slug} href={`/terminal/${w.slug}`} className="group flex min-h-36 flex-col justify-between bg-ink p-4 transition-colors hover:bg-ink-2">
            <div className="flex items-start justify-between gap-3">
              <span className="num text-[11px] text-muted group-hover:text-accent">{w.code}</span>
              <StatusTag status={status[w.slug]} />
            </div>
            <div>
              <div className="font-display text-xl tracking-[-0.01em]">{w.label}</div>
              <div className="mt-1 text-[13px] text-muted">{w.desc}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="border border-line xl:col-span-2">
          <h2 className="border-b border-line bg-ink-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em]">Engine status</h2>
          <table className="w-full text-left text-[13px]">
            <tbody>
              {MODULES.map((m) => (
                <tr key={m.slug} className="border-b border-line-2 last:border-0 align-top">
                  <td className="num w-12 px-3 py-3 text-[11px] text-muted">{m.index}</td>
                  <td className="py-3 pr-3 text-fg">{m.title}</td>
                  <td className="hidden py-3 pr-3 text-muted md:table-cell">{m.statusNote}</td>
                  <td className="px-3 py-3 text-right">
                    <StatusTag status={m.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="border border-line">
          <h2 className="border-b border-line bg-ink-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em]">Conventions</h2>
          <ul className="space-y-3 p-4 text-[13px] leading-relaxed text-[#c3c7ba]">
            <li>Rates and volatilities are annualised decimals entered as percentages.</li>
            <li>Same seed + same inputs ⇒ identical output, on any machine.</li>
            <li>Exports include the full input configuration alongside results.</li>
            <li>Saved configurations are stored only in this browser (localStorage).</li>
            <li>
              Full methodology in the{" "}
              <Link href="/docs/mathematical-assumptions" className="text-accent link-u">
                documentation
              </Link>
              .
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
