import type { Metadata } from "next";
import { TerminalShell } from "@/components/terminal/TerminalShell";

export const metadata: Metadata = {
  title: { default: "Research Terminal", template: "%s · Qorvant Terminal" },
  description: "Qorvant research terminal: probabilistic modeling, liquidity, contagion, portfolio risk and optimisation, computed in your browser.",
};

export default function TerminalLayout({ children }: { children: React.ReactNode }) {
  return <TerminalShell>{children}</TerminalShell>;
}
