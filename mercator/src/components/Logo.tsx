export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="12" fill="none" stroke="var(--color-brass)" strokeWidth="1.4" />
      <path d="M4 16h24M16 4v24" stroke="var(--color-line)" strokeWidth="1" />
      <path d="M16 3.5l2.8 12.5L16 28.5 13.2 16z" fill="var(--color-fg)" />
      <path d="M16 3.5l2.8 12.5h-5.6z" fill="var(--color-rhumb)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <Mark />
      <span className="display text-[19px] font-medium">Mercator</span>
    </span>
  );
}
