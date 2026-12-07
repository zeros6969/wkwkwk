import { DocsSidebar } from "@/components/DocsSidebar";
import { DOCS, docPlainText } from "@/lib/content/docs";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const index = DOCS.map((d) => ({ slug: d.slug, title: d.title, group: d.group, text: `${d.summary} ${docPlainText(d)}` }));
  return (
    <div className="mx-auto grid max-w-[1440px] gap-10 px-5 md:px-10 lg:grid-cols-12">
      <aside className="border-line pt-10 lg:col-span-3 lg:border-r lg:pr-8 lg:pt-0">
        <DocsSidebar index={index} />
      </aside>
      <div className="pb-24 lg:col-span-9 lg:pl-4">{children}</div>
    </div>
  );
}
