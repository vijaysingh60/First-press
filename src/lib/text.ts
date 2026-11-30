import slugifyLib from "slugify";

export function slugify(input: string, maxLen = 80) {
  const s = slugifyLib(input, { lower: true, strict: true, trim: true });
  return s.slice(0, maxLen).replace(/-+$/g, "") || "story";
}

/** Strip HTML tags/entities from feed content into plain text. */
export function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#8217;|&#x2019;/g, "’")
    .replace(/&#8216;/g, "‘")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&#8212;/g, "-")
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOPWORDS = new Set(
  "a an the and or of to in on for with by from at as is are was were be been its it this that these those into over after amid via new says said will has have had not but up out about than more most how why what who".split(
    " ",
  ),
);

/** Normalised token set used to spot two headlines about the same event. */
export function titleTokens(title: string): string[] {
  const cleaned = title
    // Google News appends " - Publisher"
    .replace(/\s[-|–]\s[^-|–]{2,40}$/, "")
    .toLowerCase()
    .replace(/(\d)[,.](\d)/g, "$1$2")
    .replace(/[^a-z0-9₹$ ]+/g, " ");
  const tokens = cleaned
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map((t) => (t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t));
  return Array.from(new Set(tokens)).sort();
}

export function jaccard(a: string[], b: string[]) {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  const inter = a.filter((t) => setB.has(t)).length;
  return inter / (a.length + b.length - inter);
}

export function truncate(s: string, n: number) {
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

export function readingTime(markdown: string) {
  const words = markdown.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
