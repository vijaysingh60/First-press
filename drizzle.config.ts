import { defineConfig } from "drizzle-kit";
import { dbConfig } from "./src/db/env";

const { url, authToken } = dbConfig();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: url.startsWith("file:") ? "sqlite" : "turso",
  dbCredentials: { url, authToken },
});
