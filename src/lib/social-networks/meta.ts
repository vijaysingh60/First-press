import { SITE } from "../site";
import { captionsWithLinks } from "../social";
import { env, failed, NetworkError, type Network } from "./types";

/**
 * Instagram and Facebook both go through the Meta Graph API with one Page access token
 * (Facebook Login). A Page token made from a long-lived user token does not expire.
 */
const graph = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || "v27.0"}`;

async function graphPost(path: string, params: Record<string, string>, step: string, network: string) {
  const res = await fetch(`${graph()}${path}`, {
    method: "POST",
    body: new URLSearchParams({ ...params, access_token: env("META_PAGE_ACCESS_TOKEN") }),
  });
  if (!res.ok) throw await failed(network, step, res);
  return (await res.json()) as { id: string; post_id?: string };
}

async function graphGet<T>(path: string, fields: string) {
  const url = `${graph()}${path}?fields=${fields}&access_token=${encodeURIComponent(env("META_PAGE_ACCESS_TOKEN"))}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  return (await res.json()) as T;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const instagram: Network = {
  id: "instagram",
  label: "Instagram",
  env: ["META_PAGE_ACCESS_TOKEN", "INSTAGRAM_ACCOUNT_ID"],
  help: "Instagram professional account linked to your Facebook Page; token needs instagram_basic, instagram_content_publish, pages_read_engagement.",
  format: "portrait",
  imageType: "jpeg",
  async post({ article }) {
    if (/localhost|127\.0\.0\.1/.test(SITE.url)) {
      throw new NetworkError("Instagram fetches the image from your site, so NEXT_PUBLIC_SITE_URL must be a public URL.", false);
    }
    const ig = env("INSTAGRAM_ACCOUNT_ID");
    // Instagram downloads the card itself and accepts JPEG only.
    const imageUrl = `${SITE.url}/api/social/${article.slug}?format=portrait&type=jpg&v=${article.updatedAt.getTime()}`;
    const container = await graphPost(
      `/${ig}/media`,
      { image_url: imageUrl, caption: captionsWithLinks(article).instagram, alt_text: article.headline },
      "create media",
      "Instagram",
    );
    // Images are usually ready at once; wait briefly if Meta is still processing.
    for (let i = 0; i < 10; i++) {
      const s = await graphGet<{ status_code?: string }>(`/${container.id}`, "status_code");
      if (!s?.status_code || s.status_code === "FINISHED") break;
      if (s.status_code === "ERROR" || s.status_code === "EXPIRED") {
        throw new NetworkError(`Instagram could not process the image (${s.status_code}).`);
      }
      await sleep(3000);
    }
    const media = await graphPost(`/${ig}/media_publish`, { creation_id: container.id }, "publish", "Instagram");
    const info = await graphGet<{ permalink?: string }>(`/${media.id}`, "permalink");
    return { id: media.id, url: info?.permalink ?? null };
  },
};

export const facebook: Network = {
  id: "facebook",
  label: "Facebook Page",
  env: ["META_PAGE_ACCESS_TOKEN", "FACEBOOK_PAGE_ID"],
  help: "Page access token with pages_manage_posts and pages_read_engagement.",
  // A link post: Facebook shows the story's Open Graph card (the "link" image) and sends clicks to the site.
  format: "link",
  imageType: "png",
  async post({ article, articleUrl }) {
    const page = env("FACEBOOK_PAGE_ID");
    const caption = article.captions?.linkedin || article.dek || article.headline;
    const res = await graphPost(`/${page}/feed`, { message: caption, link: articleUrl }, "post", "Facebook");
    const [pageId, postId] = res.id.split("_");
    return { id: res.id, url: postId ? `https://www.facebook.com/${pageId}/posts/${postId}` : null };
  },
};
