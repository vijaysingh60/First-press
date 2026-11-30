/**
 * Where the database lives. Local dev: a SQLite file. Production: a Turso (libSQL) database.
 *
 * Accepts DATABASE_URL / DATABASE_AUTH_TOKEN, or the TURSO_DATABASE_URL / TURSO_AUTH_TOKEN that
 * the Vercel Turso integration sets, including with a custom prefix (e.g. STORAGE_TURSO_DATABASE_URL).
 */
function find(exact: string[], suffix: string) {
  for (const name of exact) if (process.env[name]) return process.env[name];
  const key = Object.keys(process.env).find((k) => k.endsWith(suffix) && process.env[k]);
  return key ? process.env[key] : undefined;
}

export function dbConfig() {
  const url = find(["DATABASE_URL", "TURSO_DATABASE_URL"], "TURSO_DATABASE_URL");
  const authToken = find(["DATABASE_AUTH_TOKEN", "TURSO_AUTH_TOKEN"], "TURSO_AUTH_TOKEN");
  if (!url && process.env.VERCEL) {
    throw new Error(
      "No database configured. Connect the Turso integration to this Vercel project (it sets " +
        "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN), or set DATABASE_URL and DATABASE_AUTH_TOKEN.",
    );
  }
  return { url: url ?? "file:./data/firstpress.db", authToken };
}
