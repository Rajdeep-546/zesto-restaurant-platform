import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return [
    { url: `${base}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${base}/menu`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/reservation`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/orders`, lastModified: new Date(), changeFrequency: "daily", priority: 0.6 },
  ];
}
