import { renderCard } from "../render-card";
import { env, failed, type Network } from "./types";

const API = "https://api.linkedin.com/rest";

function headers(json = true) {
  return {
    Authorization: `Bearer ${env("LINKEDIN_ACCESS_TOKEN")}`,
    "Linkedin-Version": process.env.LINKEDIN_API_VERSION || "202611",
    "X-Restli-Protocol-Version": "2.0.0",
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

/**
 * LinkedIn commentary is "little text": these characters are markup and must be escaped,
 * or the post is cut off at the first one. Hashtags become real hashtag links.
 */
export function littleText(text: string) {
  const escaped = text.replace(/[\\|{}@[\]()<>#*_~]/g, (c) => `\\${c}`);
  return escaped.replace(/\\#([\p{L}\p{N}_]+)/gu, (_, tag) => `{hashtag|\\#|${tag}}`);
}

export const linkedin: Network = {
  id: "linkedin",
  label: "LinkedIn page",
  env: ["LINKEDIN_ACCESS_TOKEN", "LINKEDIN_ORGANIZATION_ID"],
  help: "Community Management API token with w_organization_social, from a page admin. Tokens last 60 days.",
  format: "link",
  imageType: "png",
  async post({ article, articleUrl }) {
    const owner = `urn:li:organization:${env("LINKEDIN_ORGANIZATION_ID")}`;

    // LinkedIn doesn't scrape links for API posts, so upload the card as the article thumbnail.
    const init = await fetch(`${API}/images?action=initializeUpload`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ initializeUploadRequest: { owner } }),
    });
    if (!init.ok) throw await failed("LinkedIn", "image upload setup", init);
    const { value } = (await init.json()) as { value: { uploadUrl: string; image: string } };

    const png = await renderCard(article, "link", "png");
    const put = await fetch(value.uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${env("LINKEDIN_ACCESS_TOKEN")}` },
      body: new Uint8Array(png),
    });
    if (!put.ok) throw await failed("LinkedIn", "image upload", put);

    const res = await fetch(`${API}/posts`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        author: owner,
        commentary: littleText(article.captions?.linkedin || article.headline),
        visibility: "PUBLIC",
        distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
        content: {
          article: {
            source: articleUrl,
            thumbnail: value.image,
            title: article.headline,
            description: article.dek.slice(0, 250),
          },
        },
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false,
      }),
    });
    if (!res.ok) throw await failed("LinkedIn", "post", res);
    const urn = res.headers.get("x-restli-id") ?? "";
    return { id: urn, url: urn ? `https://www.linkedin.com/feed/update/${urn}/` : null };
  },
};
