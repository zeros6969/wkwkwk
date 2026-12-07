import Link from "next/link";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { FanFigure } from "@/components/FanFigure";
import { HeroField } from "@/components/HeroField";
import { SectionHead, StatusTag } from "@/components/Section";
import { Tex } from "@/components/Tex";
import { MODULES } from "@/lib/content/modules";
import { RESEARCH } from "@/lib/content/research";
import { DATA_ADAPTERS } from "@/lib/market/types";

const FOUNDATIONS = [
  {
    k: "Stochastic calculus",
    tex: "dS_t = \\mu S_t\\,dt + \\sigma S_t\\,dW_t",
    note: "Prices as continuous-time random processes. The Probability Engine uses the exact solution of this SDE, so path discretisation adds no bias.",
  },
  {
    k: "Probabilistic computation",
    tex: "\\hat{\\mathbb{E}}[f(S_T)] = \\tfrac{1}{N}\\sum_{i=1}^{N} f\\big(S_T^{(i)}\\big)",
    note: "Monte Carlo estimators with seeded, reproducible random streams and reported standard errors.",
  },
  {
    k: "Graph theory",
    tex: "\\Lambda_{ij} = (1-R)\\,\\frac{E_{ij}}{C_i}",
    note: "Protocols as nodes, exposures as weighted directed edges. Stress moves along edges in proportion to capital buffers.",
  },
  {
    k: "Statistical inference",
    tex: "\\rho_{ij} = \\frac{\\operatorname{Cov}(r_i,r_j)}{\\sigma_i\\sigma_j}",
    note: "Correlation, realised volatility and regime classification estimated from public market data, with sample sizes shown.",
  },
  {
    k: "Quantum-inspired optimisation",
    tex: "\\min_{x \\in \\{0,1\\}^n} x^{\\top} Q\\, x",
    note: "Discrete allocation written as QUBO — the input format of quantum annealers — and solved here with classical annealing on ordinary CPUs.",
  },
  {
    k: "Numerical methods",
    tex: "w_{k+1} = \\Pi_{\\mathcal{C}}\\big(y_k - \\tfrac{1}{L}\\nabla f(y_k)\\big)",
    note: "Accelerated projected gradient with exact projection onto the constrained simplex; Cholesky factorisation for correlated draws.",
  },
  {
    k: "Financial network analysis",
    tex: "\\mathrm{SI} = \\sum_i \\frac{C_i}{\\sum_j C_j}\\,h_i",
    note: "Capital-weighted systemic impact separates the direct shock from the loss produced by propagation.",
  },
];

const COMMERCIAL = [
  ["Individual research subscriptions", "Saved workspaces across devices, larger path counts, scheduled recomputation."],
  ["Professional quantitative tools", "Extended models (stochastic volatility, regime switching), batch scenario runs."],
  ["Protocol intelligence dashboards", "Dependency and liquidity monitoring for a specific protocol's own exposures."],
  ["Developer API access", "Authenticated, metered access to the computational engines over HTTP."],
  ["Institutional research services", "Bespoke modelling engagements under clearly scoped methodology."],
];

export default function Home() {
  return (
    <>
      {/* ───────── Hero ───────── */}
      <section aria-labelledby="hero-title" className="relative border-b border-line">
        <div className="mx-auto grid max-w-[1440px] lg:grid-cols-12">
          <div className="flex flex-col justify-between border-line px-5 pb-12 pt-14 md:px-10 lg:col-span-5 lg:border-r lg:pb-14 lg:pt-20">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-accent" />
                <span className="label text-accent">Quantitative Intelligence Infrastructure</span>
              </div>
              <h1 id="hero-title" className="mt-10 font-display text-[clamp(2.9rem,6.4vw,6.25rem)] font-light leading-[0.92] tracking-[-0.045em]">
                Markets are not deterministic.
              </h1>
              <p className="mt-5 font-display text-[clamp(1.6rem,3.2vw,3rem)] font-light leading-none tracking-[-0.03em] text-muted">Neither is intelligence.</p>
              <p className="mt-10 max-w-[46ch] text-[17px] leading-relaxed text-[#c3c7ba]">
                Qorvant develops quantum-inspired computational infrastructure for understanding liquidity, uncertainty, and systemic risk across decentralized financial markets.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <Link href="/terminal" className="btn btn-primary">
                  Launch Terminal <span aria-hidden>→</span>
                </Link>
                <Link href="#infrastructure" className="btn btn-ghost">
                  Explore Infrastructure
                </Link>
              </div>
            </div>
            <dl className="mt-16 grid grid-cols-3 border-t border-line pt-5">
              {[
                ["Modules", "5 of 6 running"],
                ["Hardware", "Classical CPU"],
                ["Status", "Research preview"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="label">{k}</dt>
                  <dd className="num mt-1.5 text-[12px] text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid-paper relative min-h-[460px] border-t border-line lg:col-span-7 lg:min-h-[680px] lg:border-t-0">
            <div className="absolute inset-0 bg-ink/80" />
            <div className="relative h-full">
              <HeroField />
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Premise ───────── */}
      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="label md:col-span-3">§00 — Premise</div>
          <p className="font-display text-[clamp(1.5rem,3vw,2.6rem)] font-light leading-[1.15] tracking-[-0.02em] md:col-span-8">
            A price forecast is one draw from a distribution that was never shown. Qorvant keeps the whole distribution in view — the median, the tails, and the paths that connect
            them — <span className="text-accent">beyond the single outcome.</span>
          </p>
        </div>
      </section>

      {/* ───────── Infrastructure ───────── */}
      <section id="infrastructure" aria-labelledby="infra-title" className="mx-auto max-w-[1440px] px-5 pb-24 md:px-10 md:pb-32">
        <SectionHead index="01" label="Infrastructure" id="infra-title" title="A computational framework for financial complexity.">
          Six modules, each a self-contained engine with explicit assumptions. Status markers distinguish what runs today from what is designed but not yet built.
        </SectionHead>
        <div className="mt-8 grid md:grid-cols-12 md:gap-10"><div className="flex flex-wrap gap-x-6 gap-y-2 md:col-span-9 md:col-start-4">
          <span className="label">
            <span className="text-accent">●</span> available
          </span>
          <span className="label">
            <span className="text-warn">◐</span> partial
          </span>
          <span className="label">○ planned</span>
        </div></div>
        <ol className="mt-12 border-b border-line">
          {MODULES.map((m) => (
            <li key={m.slug} className="group grid gap-6 border-t border-line py-10 md:grid-cols-12 md:gap-10">
              <div className="flex items-start justify-between md:col-span-3 md:flex-col md:justify-start md:gap-5">
                <span className="num text-[clamp(2.5rem,4.5vw,4rem)] font-light leading-none text-line transition-colors group-hover:text-accent">{m.index}</span>
                <StatusTag status={m.status} />
              </div>
              <div className="md:col-span-5">
                <h3 className="font-display text-[clamp(1.6rem,2.4vw,2.25rem)] font-normal leading-tight tracking-[-0.02em]">{m.title}</h3>
                <p className="mt-4 max-w-[48ch] leading-relaxed text-[#c3c7ba]">{m.summary}</p>
                <p className="label mt-5 max-w-[56ch] normal-case leading-relaxed tracking-normal">{m.statusNote}</p>
                {m.href && (
                  <Link href={m.href} className="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-accent">
                    <span className="link-u">{m.status === "planned" ? "Read architecture" : "Open workspace"}</span> →
                  </Link>
                )}
              </div>
              <ul className="md:col-span-4">
                {m.features.map((f) => (
                  <li key={f.label} className="flex items-center justify-between gap-4 border-b border-line-2 py-2.5 text-[14px] last:border-0">
                    <span className={f.status === "planned" ? "text-muted" : "text-fg"}>{f.label}</span>
                    <span
                      className={`num text-[11px] ${f.status === "available" ? "text-accent" : f.status === "partial" ? "text-warn" : "text-muted"}`}
                      aria-label={f.status}
                      title={f.status}
                    >
                      {f.status === "available" ? "●" : f.status === "partial" ? "◐" : "○"}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* ───────── Instrument ───────── */}
      <section aria-labelledby="instrument-title" className="border-y border-line bg-ink-2">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:px-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="label">§02 — The terminal</div>
            <h2 id="instrument-title" className="mt-6 font-display text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-[1.02] tracking-[-0.03em]">
              A workstation, not a brochure.
            </h2>
            <p className="mt-6 max-w-[42ch] leading-relaxed text-[#c3c7ba]">
              Every number in the research terminal is computed in your browser from the inputs you set. Results are reproducible from a seed, exportable as CSV or JSON, and accompanied by the
              assumptions that produced them.
            </p>
            <ul className="mt-8 border-t border-line">
              {[
                ["Probability", "/terminal/probability"],
                ["Liquidity", "/terminal/liquidity"],
                ["Contagion", "/terminal/contagion"],
                ["Portfolio", "/terminal/portfolio"],
                ["Optimization", "/terminal/optimization"],
                ["Market Intelligence", "/terminal/market"],
              ].map(([l, h], i) => (
                <li key={h} className="border-b border-line">
                  <Link href={h} className="flex items-center justify-between py-3 text-[15px] transition-colors hover:text-accent">
                    <span>
                      <span className="num mr-3 text-[10px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                      {l}
                    </span>
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-line bg-ink p-5 md:p-8 lg:col-span-8">
            <FanFigure />
          </div>
        </div>
      </section>

      {/* ───────── Technology ───────── */}
      <section id="technology" aria-labelledby="tech-title" className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <SectionHead index="03" label="Technology" id="tech-title" title="Intelligence through computation.">
          Qorvant&apos;s engines are built from established mathematics. &ldquo;Quantum-inspired&rdquo; refers to problem formulations borrowed from quantum optimisation; all computation runs on
          classical hardware.
        </SectionHead>
        <dl className="mt-16 grid border-t border-line md:grid-cols-2">
          {FOUNDATIONS.map((f, i) => (
            <div key={f.k} className={`grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-line py-8 md:pr-10 ${i % 2 === 1 ? "md:border-l md:pl-10" : ""}`}>
              <span className="num pt-1 text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <dt className="font-display text-xl tracking-[-0.01em]">{f.k}</dt>
                <div className="mt-4 overflow-x-auto text-accent">
                  <Tex display>{f.tex}</Tex>
                </div>
                <dd className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-muted">{f.note}</dd>
              </div>
            </div>
          ))}
          <div className="hidden border-b border-l border-line md:block" aria-hidden>
            <div className="grid-paper h-full opacity-60" />
          </div>
        </dl>

        <div className="mt-20 grid gap-8 md:grid-cols-12">
          <div className="md:col-span-3">
            <div className="label">System architecture</div>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Market Data → Data Normalization → Computational Engines → Intelligence Layer → Research Terminal / API / SDK.
            </p>
          </div>
          <div className="overflow-x-auto border border-line p-4 md:col-span-9 md:p-6">
            <div className="min-w-[720px]">
              <ArchitectureDiagram />
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Data ───────── */}
      <section aria-labelledby="data-title" className="border-y border-line bg-ink-2">
        <div className="mx-auto max-w-[1440px] px-5 py-24 md:px-10">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="label">§04 — Market data</div>
              <h2 id="data-title" className="mt-6 font-display text-[clamp(1.9rem,3.2vw,3rem)] font-light leading-[1.04] tracking-[-0.03em]">
                Live where it is real. Labelled where it is not.
              </h2>
              <ul className="mt-8 space-y-3 text-[15px] text-[#c3c7ba]">
                {[
                  "Public, documented endpoints only; credentials stay server-side.",
                  "Server cache with timestamps and explicit stale-data flags.",
                  "Per-client request limits.",
                  "When an upstream call fails, the terminal shows the failure — never substitute numbers.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="text-accent">—</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-8">
              <table className="w-full border-collapse text-left text-[14px]">
                <caption className="sr-only">Data adapters and their implementation status</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th className="label py-3 pr-4 font-normal">Source</th>
                    <th className="label hidden py-3 pr-4 font-normal sm:table-cell">Scope</th>
                    <th className="label py-3 text-right font-normal">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {DATA_ADAPTERS.map((a) => (
                    <tr key={a.id} className="border-b border-line-2 align-top">
                      <td className="py-4 pr-4">
                        <div className="text-fg">{a.name}</div>
                        <div className="mt-1 text-[13px] text-muted">{a.detail}</div>
                      </td>
                      <td className="hidden py-4 pr-4 text-muted sm:table-cell">{a.kind}</td>
                      <td className="py-4 text-right">{a.status === "implemented" ? <span className="tag tag-live">Implemented</span> : <span className="tag">Planned</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Research ───────── */}
      <section aria-labelledby="research-title" className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <SectionHead index="05" label="Research" id="research-title" title="Open questions, stated plainly.">
          Proposed research topics and working notes. None of these are published papers; each lists its open questions and the methods available in the terminal today.
        </SectionHead>
        <ol className="mt-14 border-t border-line">
          {RESEARCH.map((r) => (
            <li key={r.slug} className="border-b border-line">
              <Link href={`/research/${r.slug}`} className="group grid gap-2 py-6 md:grid-cols-12 md:items-baseline md:gap-10">
                <span className="num text-[11px] text-muted md:col-span-2">{r.id}</span>
                <span className="font-display text-[clamp(1.25rem,2vw,1.75rem)] tracking-[-0.015em] transition-colors group-hover:text-accent md:col-span-6">{r.title}</span>
                <span className="label md:col-span-2">{r.area}</span>
                <span className="flex items-center justify-between md:col-span-2 md:justify-end md:gap-4">
                  <span className="tag">{r.kind}</span>
                  <span aria-hidden className="text-muted group-hover:text-accent">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link href="/research" className="btn btn-ghost mt-10">
          Research archive →
        </Link>
      </section>

      {/* ───────── Commercial ───────── */}
      <section aria-labelledby="access-title" className="border-t border-line">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-24 md:grid-cols-12 md:px-10">
          <div className="md:col-span-4">
            <div className="label">§06 — Access model</div>
            <h2 id="access-title" className="mt-6 font-display text-[clamp(1.9rem,3.2vw,3rem)] font-light leading-[1.04] tracking-[-0.03em]">
              In development.
            </h2>
            <p className="mt-6 max-w-[40ch] text-[15px] leading-relaxed text-muted">
              The terminal is free to use during the research preview. The offerings below are planned; none are on sale, and no pricing has been set.
            </p>
          </div>
          <ul className="border-t border-line md:col-span-8">
            {COMMERCIAL.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 border-b border-line py-5">
                <span className="num text-[11px] text-muted">{String.fromCharCode(65 + i)}</span>
                <div>
                  <div className="text-[16px] text-fg">{t}</div>
                  <div className="mt-1 text-[14px] text-muted">{d}</div>
                </div>
                <span className="tag">Planned</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
