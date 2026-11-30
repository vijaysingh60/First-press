export const SITE = {
  name: "FirstPress",
  tagline: "Where startups get their first press.",
  description:
    "Marketing, advertising and startup news: funding rounds, campaigns, people moves and the brands building India's next decade.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  handle: "@firstpressnews",
};

export const CATEGORIES = [
  { slug: "startups", name: "Startups", blurb: "Launches, pivots, shutdowns and layoffs." },
  { slug: "funding", name: "Funding", blurb: "Who raised, how much, and from whom." },
  { slug: "marketing", name: "Marketing", blurb: "Brands, CMOs and go-to-market." },
  { slug: "martech", name: "Ad & MarTech", blurb: "The tools and platforms behind modern marketing." },
  { slug: "d2c", name: "D2C & E-com", blurb: "Direct-to-consumer brands and online retail." },
  { slug: "campaigns", name: "Campaigns", blurb: "The work: ads, launches and creative." },
  { slug: "people", name: "People", blurb: "Hires, exits and appointments." },
  { slug: "opinion", name: "Opinion", blurb: "Founder Voice and guest columns." },
  { slug: "reports", name: "Reports & Data", blurb: "Research, surveys and the numbers." },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [
  CategorySlug,
  ...CategorySlug[],
];

export function categoryName(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

/** Accent colour per category, used on the site and on social cards. */
export const CATEGORY_COLORS: Record<string, string> = {
  startups: "#2F5BFF",
  funding: "#0E9F6E",
  marketing: "#E8590C",
  martech: "#7048E8",
  d2c: "#D6336C",
  campaigns: "#F59F00",
  people: "#1098AD",
  opinion: "#495057",
  reports: "#364FC7",
};
