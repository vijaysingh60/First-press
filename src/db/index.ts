import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Local dev uses a SQLite file. In production point DATABASE_URL at a Turso
 * (libSQL) database and set DATABASE_AUTH_TOKEN; no code changes needed.
 */
const url = process.env.DATABASE_URL ?? "file:./data/firstpress.db";

const globalForDb = globalThis as unknown as {
  libsql?: ReturnType<typeof createClient>;
};

const client =
  globalForDb.libsql ??
  createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });

if (process.env.NODE_ENV !== "production") globalForDb.libsql = client;

export const db = drizzle(client, { schema });
export { schema };
