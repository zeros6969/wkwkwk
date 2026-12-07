import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DOCS } from "@/lib/content/docs";
import { DocPage } from "../DocPage";

export function generateStaticParams() {
  return DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = DOCS.find((x) => x.slug === slug);
  return d ? { title: `${d.title} — Docs`, description: d.summary } : {};
}

export default async function DocSlug({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = DOCS.find((d) => d.slug === slug);
  if (!doc) notFound();
  return <DocPage doc={doc} />;
}
