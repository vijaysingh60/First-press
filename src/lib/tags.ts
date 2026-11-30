import { eq } from "drizzle-orm";
import { db } from "@/db";
import { articleTags, tags } from "@/db/schema";
import { slugify } from "./text";

type TagInput = { name: string; kind: "company" | "person" | "topic" };

/** Replace an article's tags, creating tag rows as needed. */
export async function setArticleTags(articleId: number, input: TagInput[]) {
  await db.delete(articleTags).where(eq(articleTags.articleId, articleId));
  const unique = new Map<string, TagInput>();
  for (const t of input) {
    const name = t.name.trim();
    if (name) unique.set(slugify(name, 60), { ...t, name });
  }
  for (const [slug, t] of unique) {
    const [row] = await db
      .insert(tags)
      .values({ slug, name: t.name, kind: t.kind })
      .onConflictDoUpdate({ target: tags.slug, set: { name: t.name } })
      .returning({ id: tags.id });
    await db.insert(articleTags).values({ articleId, tagId: row.id }).onConflictDoNothing();
  }
}
