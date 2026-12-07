import type { MetadataRoute } from "next";
import { DOCS } from "@/lib/content/docs";
import { RESEARCH } from "@/lib/content/research";
import { site } from "@/lib/site";
import { WORKSPACES } from "@/lib/workspaces";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/research", "/docs", "/terminal", ...WORKSPACES.map((w) => `/terminal/${w.slug}`), ...DOCS.map((d) => `/docs/${d.slug}`), ...RESEARCH.map((r) => `/research/${r.slug}`)];
  return paths.map((p) => ({ url: `${site.url}${p}`, changeFrequency: "weekly" }));
}
