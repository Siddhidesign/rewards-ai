import type { MetadataRoute } from "next";
import { RAKUTEN_CHECKED, stores } from "@/data/stores";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["/", "/app", "/privacy"].map((path) => ({ url: SITE + path })),
    { url: `${SITE}/stores`, lastModified: RAKUTEN_CHECKED },
    ...stores.map((s) => ({ url: `${SITE}/stores/${s.id}`, lastModified: RAKUTEN_CHECKED })),
  ];
}
