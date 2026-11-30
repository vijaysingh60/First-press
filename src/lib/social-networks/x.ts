import { createHmac, randomBytes } from "node:crypto";
import { renderCard } from "../render-card";
import { env, failed, type Network } from "./types";

const API = "https://api.x.com/2";

const pct = (s: string) =>
  encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * OAuth 1.0a user-context header. Unlike OAuth 2 user tokens (2 hours), these keys don't expire,
 * which suits an unattended poster. JSON and multipart bodies are not part of the signature.
 */
export function oauthHeader(method: string, url: string, fixed?: { nonce: string; timestamp: string }) {
  const oauth: Record<string, string> = {
    oauth_consumer_key: env("X_API_KEY"),
    oauth_nonce: fixed?.nonce ?? randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: fixed?.timestamp ?? String(Math.floor(Date.now() / 1000)),
    oauth_token: env("X_ACCESS_TOKEN"),
    oauth_version: "1.0",
  };
  const u = new URL(url);
  const params = [...Object.entries(oauth), ...u.searchParams.entries()]
    .map(([k, v]) => [pct(k), pct(v)])
    .sort(([a, av], [b, bv]) => (a === b ? (av < bv ? -1 : 1) : a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const base = [method.toUpperCase(), pct(`${u.origin}${u.pathname}`), pct(params)].join("&");
  const key = `${pct(env("X_API_SECRET"))}&${pct(env("X_ACCESS_TOKEN_SECRET"))}`;
  oauth.oauth_signature = createHmac("sha1", key).update(base).digest("base64");
  return `OAuth ${Object.entries(oauth)
    .map(([k, v]) => `${pct(k)}="${pct(v)}"`)
    .join(", ")}`;
}

/** X counts every link as 23 characters. Keep the text inside 280 with the link added. */
export function xText(caption: string, url: string) {
  const room = 280 - 24;
  const text = caption.length > room ? `${caption.slice(0, room - 1).trimEnd()}…` : caption;
  return `${text} ${url}`;
}

export const x: Network = {
  id: "x",
  label: "X",
  env: ["X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET"],
  help: "App keys plus the posting account's access token and secret (read and write). X bills per post; a post with a link costs about $0.20.",
  format: "x",
  imageType: "png",
  async post({ article, articleUrl }) {
    const form = new FormData();
    form.append("media", new Blob([new Uint8Array(await renderCard(article, "x", "png"))], { type: "image/png" }), "card.png");
    form.append("media_category", "tweet_image");
    const uploadUrl = `${API}/media/upload`;
    const up = await fetch(uploadUrl, {
      method: "POST",
      headers: { Authorization: oauthHeader("POST", uploadUrl) },
      body: form,
    });
    if (!up.ok) throw await failed("X", "image upload", up);
    const media = (await up.json()) as { data: { id: string } };

    const postUrl = `${API}/tweets`;
    const res = await fetch(postUrl, {
      method: "POST",
      headers: { Authorization: oauthHeader("POST", postUrl), "Content-Type": "application/json" },
      body: JSON.stringify({
        text: xText(article.captions?.x || article.headline, articleUrl),
        media: { media_ids: [media.data.id] },
      }),
    });
    if (!res.ok) throw await failed("X", "post", res);
    const { data } = (await res.json()) as { data: { id: string } };
    return { id: data.id, url: `https://x.com/i/web/status/${data.id}` };
  },
};
