import type { SocialNetwork } from "@/db/schema";
import { facebook, instagram } from "./meta";
import { linkedin } from "./linkedin";
import { x } from "./x";
import type { Network } from "./types";

export const NETWORKS: Record<SocialNetwork, Network> = { instagram, facebook, linkedin, x };

/** SOCIAL_DRY_RUN=1: go through the whole queue and render every card, but never call a network. */
export function isDryRun() {
  return /^(1|true|yes)$/i.test(process.env.SOCIAL_DRY_RUN ?? "");
}

export function isConnected(network: SocialNetwork) {
  return isDryRun() || NETWORKS[network].env.every((name) => !!process.env[name]);
}
