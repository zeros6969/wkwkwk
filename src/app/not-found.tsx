import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main id="main" className="grid-paper flex min-h-screen flex-col">
      <div className="flex min-h-screen flex-col bg-ink/85 px-5 md:px-10">
        <header className="flex h-14 items-center border-b border-line">
          <Link href="/" aria-label="Qorvant — home">
            <Logo />
          </Link>
        </header>
        <div className="flex flex-1 flex-col justify-center py-24">
          <div className="label">Error 404 · state not found</div>
          <h1 className="mt-6 max-w-[16ch] font-display text-[clamp(2.5rem,7vw,6rem)] font-light leading-[0.95] tracking-[-0.04em]">This path has zero probability mass.</h1>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-primary">
              Return home →
            </Link>
            <Link href="/docs" className="btn btn-ghost">
              Documentation
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
