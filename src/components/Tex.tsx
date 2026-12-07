import katex from "katex";

/** KaTeX rendering. Works in server and client components. */
export function Tex({ children, display = false, className = "" }: { children: string; display?: boolean; className?: string }) {
  const html = katex.renderToString(children, { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
