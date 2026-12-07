import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WORKSPACES } from "@/lib/workspaces";
import { WorkspaceSwitch } from "@/components/terminal/WorkspaceSwitch";

export function generateStaticParams() {
  return WORKSPACES.map((w) => ({ workspace: w.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ workspace: string }> }): Promise<Metadata> {
  const { workspace } = await params;
  const w = WORKSPACES.find((x) => x.slug === workspace);
  return w ? { title: w.label, description: w.desc } : {};
}

export default async function WorkspacePage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  if (!WORKSPACES.some((w) => w.slug === workspace)) notFound();
  return <WorkspaceSwitch slug={workspace} />;
}
