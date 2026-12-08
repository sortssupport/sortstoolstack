import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

/**
 * Branded 1200×630 social / search preview images, generated at build time.
 * Every page gets the SortsToolStack logo plus its own title, e.g. /og/blog/<slug>.png
 */

type Card = { title: string; eyebrow: string; subtitle?: string };

export const getStaticPaths = (async () => {
  const guides = await getCollection("blog");
  const pages: { slug: string; card: Card }[] = [
    { slug: "about", card: { eyebrow: "About us", title: "Useful tools. Clear explanations. A more thoughtful web." } },
    { slug: "contact", card: { eyebrow: "Contact", title: "We’d like to hear from you.", subtitle: "support@sortstoolstack.in" } },
    { slug: "blog", card: { eyebrow: "Developer guides", title: "Practical tutorials for everyday development work." } },
    { slug: "privacy-policy", card: { eyebrow: "Legal", title: "Privacy policy" } },
    { slug: "terms", card: { eyebrow: "Legal", title: "Terms of service" } },
    ...guides.map((g) => ({
      slug: `blog/${g.id}`,
      card: { eyebrow: g.data.category, title: g.data.title, subtitle: g.data.readingTime },
    })),
  ];
  return pages.map(({ slug, card }) => ({ params: { slug }, props: card }));
}) satisfies GetStaticPaths;

const W = 1200;
const H = 630;
const FONT = "'Segoe UI', Inter, 'Helvetica Neue', Arial, 'DejaVu Sans', 'Liberation Sans', sans-serif";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Greedy word-wrap by character budget (SVG has no native wrapping). */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    return kept;
  }
  return lines;
}

let logoCache: Buffer | undefined;
async function logo() {
  logoCache ??= await sharp(await readFile(join(process.cwd(), "public/logos/sortstoolstack-logo.webp")))
    .resize({ height: 150 })
    .png()
    .toBuffer();
  return logoCache;
}

export const GET: APIRoute = async ({ props }) => {
  const { title, eyebrow, subtitle } = props as Card;
  const size = title.length > 60 ? 54 : title.length > 36 ? 62 : 70;
  const lines = wrap(title, Math.floor(1900 / size), 3);
  const lineH = Math.round(size * 1.15);
  const titleTop = 290 + size;
  const eyebrowW = Math.min(900, eyebrow.length * 15 + 56);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bar" x1="0" x2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".5" stop-color="#6366f1"/><stop offset="1" stop-color="#d946ef"/></linearGradient>
    <linearGradient id="txt" x1="0" x2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#312e81"/></linearGradient>
    <radialGradient id="g1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2"><stop offset="0" stop-color="#a855f7" stop-opacity=".30"/><stop offset="1" stop-color="#a855f7" stop-opacity="0"/></radialGradient>
    <radialGradient id="g3"><stop offset="0" stop-color="#6366f1" stop-opacity=".25"/><stop offset="1" stop-color="#6366f1" stop-opacity="0"/></radialGradient>
    <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="#6366f1" stroke-opacity=".07"/></pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="#ffffff"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <circle cx="60" cy="40" r="420" fill="url(#g1)"/>
  <circle cx="1180" cy="620" r="460" fill="url(#g2)"/>
  <circle cx="1100" cy="40" r="380" fill="url(#g3)"/>
  <rect width="${W}" height="10" fill="url(#bar)"/>
  <rect y="${H - 10}" width="${W}" height="10" fill="url(#bar)"/>
  <rect x="80" y="${titleTop - size - 70}" rx="22" width="${eyebrowW}" height="44" fill="#eef2ff" stroke="#c7d2fe"/>
  <text x="${80 + eyebrowW / 2}" y="${titleTop - size - 40}" text-anchor="middle" font-family="${FONT}" font-size="22" font-weight="700" letter-spacing="2" fill="#4338ca">${esc(eyebrow.toUpperCase())}</text>
  ${lines
    .map(
      (l, i) =>
        `<text x="80" y="${titleTop + i * lineH}" font-family="${FONT}" font-size="${size}" font-weight="800" letter-spacing="-1" fill="url(#txt)">${esc(l)}</text>`,
    )
    .join("\n  ")}
  ${subtitle ? `<text x="80" y="${titleTop + lines.length * lineH + 18}" font-family="${FONT}" font-size="26" font-weight="600" fill="#64748b">${esc(subtitle)}</text>` : ""}
  <text x="${W - 80}" y="${H - 48}" text-anchor="end" font-family="${FONT}" font-size="26" font-weight="700" fill="#4f46e5">sortstoolstack.in</text>
</svg>`;

  const png = await sharp(Buffer.from(svg))
    .composite([{ input: await logo(), left: 70, top: 40 }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
