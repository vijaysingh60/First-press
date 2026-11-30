/* Satori (next/og) markup: flexbox only, inline styles, every multi-child div needs display:flex. */
import type { Article } from "@/db/schema";
import { categoryName, CATEGORY_COLORS, SITE } from "@/lib/site";

const INK = "#15130f";
const PAPER = "#faf8f3";
const BRAND = "#e2401c";

type Size = { width: number; height: number };

/** Scale type off the shorter side so all five formats stay balanced. */
function metrics({ width, height }: Size) {
  const base = Math.min(width, height);
  const landscape = width / height > 1.3;
  const tall = height / width > 1.5;
  return {
    pad: Math.round(base * (landscape ? 0.075 : 0.08)),
    // Landscape cards have spare width, so type can run larger than the short side suggests.
    u: landscape ? height / 760 : tall ? (base / 1080) * 1.15 : base / 1080,
    landscape,
    tall,
  };
}

/** Shrink the headline as it gets longer so it never overflows. */
function headlineSize(text: string, u: number, landscape: boolean) {
  const len = text.length;
  const big = landscape ? 76 : 92;
  const size = len < 50 ? big : len < 80 ? big * 0.85 : len < 110 ? big * 0.72 : big * 0.62;
  return Math.round(size * u);
}

function Logo({ u, color = INK }: { u: number; color?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", fontFamily: "Fraunces", fontWeight: 900, fontSize: 44 * u, color }}>
      <span>First</span>
      <span style={{ color: BRAND }}>Press</span>
    </div>
  );
}

function Footer({ u, color = INK, sub }: { u: number; color?: string; sub: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
      <Logo u={u} color={color} />
      <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 500, fontSize: 24 * u, color: sub }}>
        {SITE.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
      </div>
    </div>
  );
}

function Chip({ text, bg, color = "#fff", u }: { text: string; bg: string; color?: string; u: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignSelf: "flex-start",
        background: bg,
        color,
        fontFamily: "Inter",
        fontWeight: 800,
        fontSize: 24 * u,
        letterSpacing: 2 * u,
        textTransform: "uppercase",
        padding: `${10 * u}px ${20 * u}px`,
        borderRadius: 999,
      }}
    >
      {text}
    </div>
  );
}

function Frame({
  size,
  bg,
  children,
}: {
  size: Size;
  bg: string;
  children: React.ReactNode;
}) {
  const { pad, u } = metrics(size);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: bg,
        padding: pad,
        position: "relative",
      }}
    >
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0, right: 0, height: 14 * u, background: BRAND }} />
      {children}
    </div>
  );
}

function FundingCard({ a, size }: { a: Article; size: Size }) {
  const { u, landscape } = metrics(size);
  const accent = CATEGORY_COLORS.funding;
  const c = a.card;
  const meta = [c.round, c.investors ? `led by ${c.investors}` : null].filter(Boolean).join(" · ");
  return (
    <Frame size={size} bg={PAPER}>
      <Chip text={c.kicker || "Funding"} bg={accent} u={u} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        {c.company && (
          <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 700, fontSize: (landscape ? 44 : 52) * u, color: INK }}>
            {c.company}
          </div>
        )}
        {c.bigNumber && (
          <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 900, fontSize: (landscape ? 190 : 230) * u, color: accent, lineHeight: 1 }}>
            {c.bigNumber}
          </div>
        )}
        {meta && (
          <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 500, fontSize: 32 * u, color: "#4a453f", marginTop: 12 * u }}>
            {meta}
          </div>
        )}
        <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 700, fontSize: headlineSize(a.headline, u, landscape) * 0.55, color: INK, marginTop: 28 * u, lineHeight: 1.2 }}>
          {a.headline}
        </div>
      </div>
      <Footer u={u} sub="#6b6660" />
    </Frame>
  );
}

function PeopleCard({ a, size }: { a: Article; size: Size }) {
  const { u, landscape } = metrics(size);
  const accent = CATEGORY_COLORS.people;
  const c = a.card;
  const name = c.person || a.headline;
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <Frame size={size} bg={PAPER}>
      <Chip text={c.kicker || "People"} bg={accent} u={u} />
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", alignItems: landscape ? "center" : "flex-start", flex: 1, justifyContent: "center", gap: 40 * u }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 220 * u,
            height: 220 * u,
            borderRadius: 999,
            background: accent,
            color: "#fff",
            fontFamily: "Fraunces",
            fontWeight: 900,
            fontSize: 96 * u,
          }}
        >
          {initials}
        </div>
        <div style={{ display: "flex", flexDirection: "column", ...(landscape ? { flex: 1 } : {}) }}>
          <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 900, fontSize: (landscape ? 84 : 100) * u, color: INK, lineHeight: 1.05 }}>
            {name}
          </div>
          {c.role && (
            <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 700, fontSize: 40 * u, color: accent, marginTop: 16 * u }}>
              {c.role}
            </div>
          )}
          {c.person && (
            <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 500, fontSize: 30 * u, color: "#4a453f", marginTop: 24 * u, lineHeight: 1.35 }}>
              {a.headline}
            </div>
          )}
        </div>
      </div>
      <Footer u={u} sub="#6b6660" />
    </Frame>
  );
}

function QuoteCard({ a, size }: { a: Article; size: Size }) {
  const { u, landscape } = metrics(size);
  const c = a.card;
  const quote = c.quote ?? a.headline;
  return (
    <Frame size={size} bg={INK}>
      <Chip text={c.kicker || categoryName(a.category)} bg={BRAND} u={u} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 900, fontSize: 200 * u, color: BRAND, lineHeight: 0.6, height: 110 * u }}>
          “
        </div>
        <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 700, fontSize: headlineSize(quote, u, landscape) * 0.9, color: PAPER, lineHeight: 1.2 }}>
          {quote}
        </div>
        {c.quoteBy && (
          <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 700, fontSize: 32 * u, color: "#cfc8bc", marginTop: 28 * u }}>
            — {c.quoteBy}
          </div>
        )}
      </div>
      <Footer u={u} color={PAPER} sub="#a39d93" />
    </Frame>
  );
}

function CampaignCard({ a, size }: { a: Article; size: Size }) {
  const { u, landscape } = metrics(size);
  const accent = CATEGORY_COLORS.campaigns;
  const c = a.card;
  return (
    <Frame size={size} bg={INK}>
      <div style={{ display: "flex", gap: 16 * u }}>
        <Chip text={c.kicker || "Campaign"} bg={accent} color={INK} u={u} />
        {c.company && <Chip text={c.company} bg="#2f2c27" u={u} />}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "flex-end", paddingBottom: 40 * u }}>
        <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 900, fontSize: headlineSize(a.headline, u, landscape), color: PAPER, lineHeight: 1.08 }}>
          {a.headline}
        </div>
        <div style={{ display: "flex", width: 120 * u, height: 10 * u, background: accent, marginTop: 32 * u }} />
      </div>
      <Footer u={u} color={PAPER} sub="#a39d93" />
    </Frame>
  );
}

function NewsCard({ a, size }: { a: Article; size: Size }) {
  const { u, landscape, tall } = metrics(size);
  const accent = CATEGORY_COLORS[a.category] ?? BRAND;
  return (
    <Frame size={size} bg={PAPER}>
      <Chip text={a.card.kicker || categoryName(a.category)} bg={accent} u={u} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 900, fontSize: headlineSize(a.headline, u, landscape), color: INK, lineHeight: 1.08 }}>
          {a.headline}
        </div>
        {(!landscape || a.headline.length < 70) && a.dek && (
          <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 500, fontSize: (tall ? 36 : 30) * u, color: "#4a453f", marginTop: 28 * u, lineHeight: 1.35 }}>
            {a.dek.length > 160 ? `${a.dek.slice(0, 157)}…` : a.dek}
          </div>
        )}
      </div>
      <Footer u={u} sub="#6b6660" />
    </Frame>
  );
}

/** Pick the template from the story type and the card data available. */
export function SocialCard({ article, size }: { article: Article; size: Size }) {
  const c = article.card ?? {};
  if (article.storyType === "funding" && c.bigNumber) return <FundingCard a={article} size={size} />;
  if (article.storyType === "people" && c.person) return <PeopleCard a={article} size={size} />;
  if (c.quote) return <QuoteCard a={article} size={size} />;
  if (article.storyType === "campaign") return <CampaignCard a={article} size={size} />;
  return <NewsCard a={article} size={size} />;
}
