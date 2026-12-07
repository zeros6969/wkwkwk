import type { Metadata } from "next";
import { DOCS } from "@/lib/content/docs";
import { DocPage } from "./DocPage";

export const metadata: Metadata = { title: "Documentation", description: "Qorvant documentation: architecture, methodology, engines, assumptions, data sources, API and integration." };

export default function DocsIndex() {
  return <DocPage doc={DOCS[0]} />;
}
