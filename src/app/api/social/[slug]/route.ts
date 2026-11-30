import { articleBySlug } from "@/lib/articles";
import { isAdmin } from "@/lib/auth";
import { renderCard } from "@/lib/render-card";
import { isSocialFormat } from "@/lib/social";

export const dynamic = "force-dynamic";

/**
 * GET /api/social/:slug?format=portrait|square|link|x|story[&type=jpg][&download=1]
 * Renders the branded social image for a story. Drafts are visible to editors only.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/social/[slug]">) {
  const { slug } = await ctx.params;
  const params = new URL(request.url).searchParams;
  const formatParam = params.get("format");
  const format = isSocialFormat(formatParam) ? formatParam : "link";
  const jpeg = params.get("type") === "jpg";

  const article = await articleBySlug(slug);
  const published = article?.status === "published";
  if (!article || (!published && !(await isAdmin()))) {
    return new Response("Not found", { status: 404 });
  }

  const image = await renderCard(article, format, jpeg ? "jpeg" : "png");
  const headers: Record<string, string> = {
    "Content-Type": jpeg ? "image/jpeg" : "image/png",
    "Cache-Control": published ? "public, max-age=3600, s-maxage=86400" : "private, no-store",
  };
  if (params.get("download")) {
    headers["Content-Disposition"] = `attachment; filename="firstpress-${article.id}-${format}.${jpeg ? "jpg" : "png"}"`;
  }
  return new Response(new Uint8Array(image), { headers });
}
