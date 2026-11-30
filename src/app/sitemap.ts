import type { MetadataRoute } from "next";
import { latestPublished } from "@/lib/articles";
import { CATEGORIES, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stories = await latestPublished(5000);
  return [
    { url: SITE.url, changeFrequency: "hourly", priority: 1 },
    ...CATEGORIES.map((c) => ({
      url: `${SITE.url}/category/${c.slug}`,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
    ...stories.map((a) => ({
      url: `${SITE.url}/news/${a.slug}`,
      lastModified: a.updatedAt,
      priority: 0.6,
    })),
  ];
}
