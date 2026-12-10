import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/atlas", "/launch", "/token"].map((p) => ({ url: `${site.url}${p}` }));
}
