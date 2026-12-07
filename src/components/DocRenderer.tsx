import type { DocBlock } from "@/lib/content/docs";
import { Tex } from "./Tex";

export function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\$[^$]+\$)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("`") && p.endsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
        if (p.startsWith("$") && p.endsWith("$") && p.length > 2) return <Tex key={i}>{p.slice(1, -1)}</Tex>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function DocBlocks({ blocks }: { blocks: DocBlock[] }) {
  return (
    <div className="prose-q">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "p":
            return (
              <p key={i}>
                <Inline text={b.text} />
              </p>
            );
          case "h":
            return (
              <h2 key={i} id={slugify(b.text)} className="mb-4 mt-12 scroll-mt-24 border-t border-line pt-6 font-display text-[22px] tracking-[-0.01em] text-fg first:mt-0">
                {b.text}
              </h2>
            );
          case "math":
            return (
              <div key={i} className="my-6 overflow-x-auto border-l border-accent bg-ink-2 px-5 py-4 text-fg">
                <Tex display>{b.tex}</Tex>
                {b.caption && <div className="label mt-2">{b.caption}</div>}
              </div>
            );
          case "code":
            return (
              <figure key={i} className="my-6 border border-line">
                <figcaption className="flex items-center justify-between border-b border-line bg-ink-2 px-4 py-2">
                  <span className="label">{b.title ?? b.lang}</span>
                  <span className="label text-[10px]">{b.lang}</span>
                </figcaption>
                <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed text-[#d4d7cb]">
                  <code>{b.code}</code>
                </pre>
              </figure>
            );
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={i} className="my-5 space-y-2.5">
                {b.items.map((it, j) => (
                  <li key={j} className="grid grid-cols-[1.75rem_1fr] text-[15.5px] leading-relaxed text-[#c3c7ba]">
                    <span className="num text-[11px] leading-[1.9] text-muted">{b.ordered ? `${j + 1}.` : "—"}</span>
                    <span>
                      <Inline text={it} />
                    </span>
                  </li>
                ))}
              </Tag>
            );
          }
          case "table":
            return (
              <div key={i} className="my-6 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-y border-line">
                      {b.head.map((h) => (
                        <th key={h} scope="col" className="label px-3 py-2.5 font-normal first:pl-0">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="border-b border-line-2 align-top">
                        {r.map((c, k) => (
                          <td key={k} className={`px-3 py-3 first:pl-0 ${k === 0 ? "text-fg" : "text-[#c3c7ba]"}`}>
                            <Inline text={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "note":
            return (
              <aside key={i} className={`my-6 border px-5 py-4 text-[15px] leading-relaxed ${b.tone === "warn" ? "border-warn/40 text-[#e9dcc0]" : "border-accent/40 text-[#dbe9c8]"}`}>
                <div className={`label mb-1.5 ${b.tone === "warn" ? "text-warn" : "text-accent"}`}>{b.tone === "warn" ? "Limitation" : "Note"}</div>
                <Inline text={b.text} />
              </aside>
            );
        }
      })}
    </div>
  );
}
