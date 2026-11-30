import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings, SOCIAL_NETWORKS, type Article, type SocialNetwork } from "@/db/schema";

export type StoryType = Article["storyType"];
export const STORY_TYPES: StoryType[] = ["news", "funding", "people", "campaign", "opinion", "data"];

export type AutopilotSettings = {
  /** Publish strong AI drafts without waiting for an editor. */
  autoPublish: boolean;
  /** Only drafts with at least this relevance score go live on their own. */
  minScore: number;
  /** Story types autopilot may publish. Opinion is left to editors by default. */
  storyTypes: StoryType[];
  /** Upper limit of stories autopilot publishes in any 24 hours. */
  maxPerDay: number;
  /** Post newly published stories to these networks (only if the network is connected). */
  autoPost: Record<SocialNetwork, boolean>;
  /** Minimum minutes between two posts on the same network, so feeds aren't flooded. */
  gapMinutes: number;
  /** No social posts between these hours (India time). Equal values turn quiet hours off. */
  quietStart: number;
  quietEnd: number;
};

export const DEFAULT_AUTOPILOT: AutopilotSettings = {
  autoPublish: false,
  minScore: 75,
  storyTypes: ["news", "funding", "people", "campaign", "data"],
  maxPerDay: 20,
  autoPost: Object.fromEntries(SOCIAL_NETWORKS.map((n) => [n, true])) as Record<SocialNetwork, boolean>,
  gapMinutes: 30,
  quietStart: 23,
  quietEnd: 7,
};

const KEY = "autopilot";

export async function getAutopilot(): Promise<AutopilotSettings> {
  const row = await db.query.settings.findFirst({ where: eq(settings.key, KEY) });
  const saved = (row?.value ?? {}) as Partial<AutopilotSettings>;
  return {
    ...DEFAULT_AUTOPILOT,
    ...saved,
    autoPost: { ...DEFAULT_AUTOPILOT.autoPost, ...saved.autoPost },
  };
}

export async function saveAutopilot(value: AutopilotSettings) {
  await db
    .insert(settings)
    .values({ key: KEY, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}
