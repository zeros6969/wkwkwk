import type { Metadata } from "next";
import Link from "next/link";
import { Tex } from "@/components/Tex";
import { RESEARCH } from "@/lib/content/research";

export const metadata: Metadata = {
  title: "Research",
  description: "Qorvant research archive: proposed research topics and working notes on probabilistic markets, liquidity, systemic risk and optimisation.",
};

export default function ResearchIndex() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-16 md:px-10 md:pt-24">
      <header className="grid gap-8 md:grid-cols-12">
        <div className="label md:col-span-3">Research archive · index</div>
        <div className="md:col-span-9">
          <h1 className="font-display text-[clamp(2.5rem,6vw,5.5rem)] font-light leading-[0.95] tracking-[-0.04em]">Research topics &amp; working notes.</h1>
          <p className="mt-8 max-w-[60ch] text-[17px] leading-relaxed text-[#c3c7ba]">
            This archive records the questions Qorvant is working on. It contains no published papers, no completed experiments and no external authors. Each entry states its open
            questions, the methods that exist in the terminal today, and the standard literature it builds on.
          </p>
        </div>
      </header>

      <div className="mt-16 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <caption className="sr-only">Research topics</caption>
          <thead>
            <tr className="border-y border-line">
              {["Ref.", "Title", "Area", "Type", "Opened"].map((h) => (
                <th key={h} scope="col" className="label py-3 pr-6 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RESEARCH.map((r) => (
              <tr key={r.slug} className="group border-b border-line align-top">
                <td className="num py-6 pr-6 text-[12px] text-muted">{r.id}</td>
                <td className="py-6 pr-6">
                  <Link href={`/research/${r.slug}`} className="font-display text-[22px] leading-tight tracking-[-0.015em] group-hover:text-accent">
                    {r.title}
                  </Link>
                  <p className="mt-2 max-w-[70ch] text-[14px] leading-relaxed text-muted">{r.abstract.split(". ")[0]}.</p>
                  {r.formula && (
                    <div className="mt-3 text-[13px] text-accent">
                      <Tex>{r.formula}</Tex>
                    </div>
                  )}
                </td>
                <td className="label py-6 pr-6">{r.area}</td>
                <td className="py-6 pr-6">
                  <span className="tag">{r.kind}</span>
                </td>
                <td className="num py-6 text-[12px] text-muted">{r.opened}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="label mt-8 normal-case tracking-normal">Entries are revised in place as work progresses. Nothing in this archive has been peer reviewed.</p>
    </div>
  );
}
