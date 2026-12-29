import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/menu", "/food/", "/reservation"],
      disallow: ["/admin", "/delivery", "/api/", "/track/"],
    },
  };
}
