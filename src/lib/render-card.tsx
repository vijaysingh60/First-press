import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { Article } from "@/db/schema";
import { cardFonts } from "./card-fonts";
import { SOCIAL_FORMATS, type SocialFormat } from "./social";
import { SocialCard } from "@/components/social-card";

export type CardImageType = "png" | "jpeg";

/** Render a story's social card. JPEG is for Instagram, which accepts nothing else. */
export async function renderCard(article: Article, format: SocialFormat, type: CardImageType = "png") {
  const size = SOCIAL_FORMATS[format];
  const res = new ImageResponse(<SocialCard article={article} size={size} />, {
    width: size.width,
    height: size.height,
    fonts: await cardFonts(),
  });
  const png = Buffer.from(await res.arrayBuffer());
  if (type === "png") return png;
  return sharp(png).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
}
