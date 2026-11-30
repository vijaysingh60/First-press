import type { Article } from "@/db/schema";
import { SITE } from "./site";

export const SOCIAL_FORMATS = {
  portrait: { width: 1080, height: 1350, label: "Instagram / LinkedIn feed (4:5)" },
  square: { width: 1080, height: 1080, label: "Square (1:1)" },
  link: { width: 1200, height: 630, label: "Link preview / Open Graph" },
  x: { width: 1600, height: 900, label: "X (16:9)" },
  story: { width: 1080, height: 1920, label: "Stories / Reels cover (9:16)" },
} as const;

export type SocialFormat = keyof typeof SOCIAL_FORMATS;

export function isSocialFormat(v: string | null): v is SocialFormat {
  return !!v && v in SOCIAL_FORMATS;
}

export function articleUrl(article: Pick<Article, "slug">) {
  return `${SITE.url}/news/${article.slug}`;
}

export function socialImageUrl(article: Pick<Article, "slug" | "updatedAt">, format: SocialFormat) {
  // `v` busts caches when the article is edited.
  return `/api/social/${article.slug}?format=${format}&v=${article.updatedAt.getTime()}`;
}

/** Captions ready to paste, with the article link added where it belongs. */
export function captionsWithLinks(article: Article) {
  const url = articleUrl(article);
  const c = article.captions ?? {
    linkedin: article.headline,
    x: article.headline,
    instagram: `${article.headline}\n\nLink in bio.`,
  };
  return {
    linkedin: `${c.linkedin}\n\nRead: ${url}`,
    x: `${c.x} ${url}`,
    instagram: c.instagram,
  };
}
