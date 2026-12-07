/**
 * Qorvant mark: a closed state circle whose tangent tail forks into two
 * trajectories — a single observation branching into a distribution.
 */
export function LogoMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <circle cx="13" cy="13" r="9.25" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="13" cy="13" r="1.75" fill="currentColor" />
      <path d="M19.6 19.6 L23.5 23.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
      <path d="M23.5 23.5 L30 23.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
      <path d="M23.5 23.5 L28.6 28.6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={22} className="text-accent" />
      <span className="font-display text-[15px] font-medium tracking-[0.22em] text-fg">QORVANT</span>
    </span>
  );
}
