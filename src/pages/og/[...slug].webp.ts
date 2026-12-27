import type { APIRoute } from "astro";
import sharp from "sharp";
import { GET as renderPng, getStaticPaths as allCards } from "./[...slug].png";

/** Small WebP versions of the article preview images, for the cards on /blog/. */
export const getStaticPaths = async () =>
  (await (allCards as () => Promise<{ params: { slug: string }; props: Record<string, unknown> }[]>)()).filter(
    ({ params }) => params.slug.startsWith("blog/"),
  );

export const GET: APIRoute = async (context) => {
  const png = await (await renderPng(context)).arrayBuffer();
  const webp = await sharp(Buffer.from(png)).resize({ width: 800 }).webp({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(webp), { headers: { "Content-Type": "image/webp" } });
};
