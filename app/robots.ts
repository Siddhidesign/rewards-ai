import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Result pages are kept out: each new one a crawler opened would spend a live price check. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/app?"] }, sitemap: `${SITE}/sitemap.xml` };
}
