import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tex } from "@/components/Tex";
import { RESEARCH } from "@/lib/content/research";

export function generateStaticParams() {
  return RESEARCH.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = RESEARCH.find((x) => x.slug === slug);
  return r ? { title: r.title, description: r.abstract.slice(0, 160) } : {};
}

export default async function ResearchNote({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const idx = RESEARCH.findIndex((x) => x.slug === slug);
  if (idx < 0) notFound();
  const r = RESEARCH[idx];
  const next = RESEARCH[(idx + 1) % RESEARCH.length];

  return (
    <article className="mx-auto max-w-[1440px] px-5 pb-28 pt-12 md:px-10 md:pt-20">
      <nav aria-label="Breadcrumb" className="label">
        <Link href="/research" className="hover:text-fg">
          Research
        </Link>{" "}
        / {r.id}
      </nav>
      <header className="mt-10 grid gap-8 border-b border-line pb-12 md:grid-cols-12">
        <div className="md:col-span-3">
          <dl className="space-y-4">
            {[
              ["Reference", r.id],
              ["Type", r.kind],
              ["Area", r.area],
              ["Opened", r.opened],
              ["Status", "Unpublished · in progress"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="label">{k}</dt>
                <dd className="num mt-1 text-[13px]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="md:col-span-9">
          <h1 className="max-w-[20ch] font-display text-[clamp(2.25rem,5vw,4.5rem)] font-light leading-[0.98] tracking-[-0.035em]">{r.title}</h1>
          {r.formula && (
            <div className="mt-10 overflow-x-auto border-l border-accent pl-6 text-[1.15rem] text-accent">
              <Tex display>{r.formula}</Tex>
            </div>
          )}
        </div>
      </header>

      <div className="grid gap-12 pt-12 md:grid-cols-12">
        <div className="space-y-14 md:col-span-7 md:col-start-4">
          <section>
            <h2 className="label">Abstract</h2>
            <p className="mt-4 text-[18px] leading-[1.7] text-[#d4d7cb]">{r.abstract}</p>
          </section>
          <section>
            <h2 className="label">Open questions</h2>
            <ol className="mt-4 border-t border-line">
              {r.questions.map((q, i) => (
                <li key={q} className="grid grid-cols-[2.5rem_1fr] border-b border-line py-4 text-[16px] leading-relaxed">
                  <span className="num text-[11px] text-accent">Q{i + 1}</span>
                  {q}
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className="label">Method &amp; current tooling</h2>
            <ul className="mt-4 space-y-3 text-[16px] leading-relaxed text-[#c3c7ba]">
              {r.method.map((m) => (
                <li key={m} className="flex gap-3">
                  <span className="text-muted">—</span>
                  {m}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="label">Background literature</h2>
            <p className="mt-2 text-[13px] text-muted">Standard references this note builds on. They are not authors or reviewers of this work.</p>
            <ul className="mt-4 space-y-2 text-[15px] text-[#c3c7ba]">
              {r.background.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>
          <section className="border-t border-line pt-6">
            <h2 className="label">Related</h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {r.related.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="btn btn-ghost btn-sm">
                    {l.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <footer className="mt-20 border-t border-line pt-6">
        <Link href={`/research/${next.slug}`} className="group flex items-baseline justify-between gap-6">
          <span className="label">Next entry</span>
          <span className="font-display text-xl group-hover:text-accent md:text-2xl">
            {next.title} →
          </span>
        </Link>
      </footer>
    </article>
  );
}
