export function SectionHead({ index, label, title, children, id }: { index: string; label: string; title: React.ReactNode; children?: React.ReactNode; id?: string }) {
  return (
    <div className="grid gap-6 border-t border-line pt-6 md:grid-cols-12 md:gap-10">
      <div className="flex items-baseline gap-4 md:col-span-3">
        <span className="num text-[11px] text-accent">§{index}</span>
        <span className="label">{label}</span>
      </div>
      <div className="md:col-span-9">
        <h2 id={id} className="max-w-[18ch] font-display text-[clamp(2.25rem,5.4vw,4.75rem)] font-light leading-[0.98] tracking-[-0.035em]">
          {title}
        </h2>
        {children && <div className="mt-6 max-w-[62ch] text-[17px] leading-relaxed text-[#c3c7ba]">{children}</div>}
      </div>
    </div>
  );
}

export function StatusTag({ status }: { status: "available" | "partial" | "planned" }) {
  if (status === "available") return <span className="tag tag-live">● Operational</span>;
  if (status === "partial") return <span className="tag tag-warn">◐ Partial</span>;
  return <span className="tag">○ Planned</span>;
}
