import Link from "next/link";
import { DocBlocks } from "@/components/DocRenderer";
import { DOCS, type DocSection } from "@/lib/content/docs";

export function DocPage({ doc }: { doc: DocSection }) {
  const i = DOCS.findIndex((d) => d.slug === doc.slug);
  const prev = DOCS[i - 1];
  const next = DOCS[i + 1];
  const headings = doc.blocks.filter((b): b is { t: "h"; text: string } => b.t === "h");
  return (
    <article className="grid gap-10 pt-10 xl:grid-cols-9 lg:pt-14">
      <div className="min-w-0 xl:col-span-7">
        <div className="label">
          Documentation / {doc.group} / <span className="text-fg">{doc.title}</span>
        </div>
        <h1 className="mt-6 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-light leading-[1] tracking-[-0.035em]">{doc.title}</h1>
        <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed text-muted">{doc.summary}</p>
        <div className="mt-10 max-w-[74ch]">
          <DocBlocks blocks={doc.blocks} />
        </div>
        <nav aria-label="Pagination" className="mt-16 grid gap-px border border-line bg-line sm:grid-cols-2">
          {prev ? (
            <Link href={`/docs/${prev.slug}`} className="bg-ink px-5 py-4 hover:bg-ink-2">
              <div className="label">← Previous</div>
              <div className="mt-1 text-fg">{prev.title}</div>
            </Link>
          ) : (
            <span className="bg-ink" />
          )}
          {next ? (
            <Link href={`/docs/${next.slug}`} className="bg-ink px-5 py-4 text-right hover:bg-ink-2">
              <div className="label">Next →</div>
              <div className="mt-1 text-fg">{next.title}</div>
            </Link>
          ) : (
            <span className="bg-ink" />
          )}
        </nav>
      </div>
      {headings.length > 1 && (
        <aside className="hidden xl:col-span-2 xl:block">
          <div className="sticky top-24">
            <div className="label">On this page</div>
            <ul className="mt-3 space-y-2 text-[13px]">
              {headings.map((h) => (
                <li key={h.text}>
                  <a href={`#${h.text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} className="text-muted hover:text-fg">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      )}
    </article>
  );
}
