import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/privacy", "/login", "/signup"], disallow: ["/api/", "/auth/", "/dashboard", "/s/"] },
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
