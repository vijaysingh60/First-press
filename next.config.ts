import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // MVP renders news pages per request (route-level `dynamic = "force-dynamic"`).
  // Turn Cache Components on later with `use cache` + cacheTag on article queries.
  cacheComponents: false,
  // Card fonts are read from disk wherever cards are rendered: the image route,
  // the cron job that posts to socials, and editor actions like "Post now".
  outputFileTracingIncludes: {
    "/*": ["./assets/fonts/**"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
