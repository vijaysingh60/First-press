import type { Article, SocialNetwork } from "@/db/schema";
import type { SocialFormat } from "../social";
import type { CardImageType } from "../render-card";

export type PostInput = {
  article: Article;
  /** Public URL of the story on the website. */
  articleUrl: string;
};

export type PostResult = { id: string; url?: string | null };

export type Network = {
  id: SocialNetwork;
  label: string;
  /** Env vars this network needs. Shown (names only) on the settings page. */
  env: string[];
  /** Where to get the credentials. */
  help: string;
  /** Which social card this network gets. */
  format: SocialFormat;
  imageType: CardImageType;
  post(input: PostInput): Promise<PostResult>;
};

/** Error from a network API, with the response body so the post log says what went wrong. */
export class NetworkError extends Error {
  constructor(
    message: string,
    /** False for errors a retry won't fix (bad token, bad request). */
    readonly retryable = true,
  ) {
    super(message);
  }
}

/** Read a failed response into a NetworkError. 5xx and 429 are worth retrying; other 4xx are not. */
export async function failed(network: string, step: string, res: Response) {
  let body = "";
  try {
    body = (await res.text()).slice(0, 500);
  } catch {}
  return new NetworkError(
    `${network} ${step} failed (${res.status}): ${body || res.statusText}`,
    res.status >= 500 || res.status === 429,
  );
}

export function env(name: string) {
  const v = process.env[name];
  if (!v) throw new NetworkError(`${name} is not set`, false);
  return v;
}
