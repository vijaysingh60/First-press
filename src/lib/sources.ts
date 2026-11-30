/**
 * News sources FirstPress watches. Each was checked to return a working RSS
 * feed on 2026-11-30. Add or remove freely; `hint` nudges the AI's category
 * choice but does not force it.
 */
export type Source = {
  id: string;
  name: string;
  url: string;
  hint?: string;
};

const gnews = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;

export const SOURCES: Source[] = [
  { id: "inc42", name: "Inc42", url: "https://inc42.com/feed/", hint: "startups" },
  { id: "yourstory", name: "YourStory", url: "https://yourstory.com/feed", hint: "startups" },
  { id: "et-startups", name: "ET Startups", url: "https://economictimes.indiatimes.com/tech/startups/rssfeeds/78570540.cms", hint: "startups" },
  { id: "techcrunch-startups", name: "TechCrunch", url: "https://techcrunch.com/category/startups/feed/", hint: "startups" },
  { id: "et-brandequity", name: "ET BrandEquity", url: "https://brandequity.economictimes.indiatimes.com/rss/topstories", hint: "marketing" },
  { id: "afaqs", name: "afaqs!", url: "https://www.afaqs.com/rss", hint: "marketing" },
  { id: "medianews4u", name: "MediaNews4U", url: "https://www.medianews4u.com/feed/", hint: "marketing" },
  { id: "marketingdive", name: "Marketing Dive", url: "https://www.marketingdive.com/feeds/news/", hint: "marketing" },
  { id: "adweek", name: "Adweek", url: "https://www.adweek.com/feed/", hint: "campaigns" },
  { id: "martech", name: "MarTech", url: "https://martech.org/feed/", hint: "martech" },
  { id: "gnews-funding", name: "Google News", url: gnews("startup raises funding India"), hint: "funding" },
  { id: "gnews-cmo", name: "Google News", url: gnews("appointed CMO OR \"chief marketing officer\" India"), hint: "people" },
  { id: "gnews-campaign", name: "Google News", url: gnews("brand launches campaign India ad film"), hint: "campaigns" },
];
