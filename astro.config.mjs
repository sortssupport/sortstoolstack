import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { readdirSync, readFileSync } from "node:fs";

// Map /blog/<slug>/ -> last modified date (updatedDate or pubDate) for the sitemap.
const blogDir = new URL("./src/content/blog/", import.meta.url);
const blogDates = new Map();
for (const file of readdirSync(blogDir).filter((f) => f.endsWith(".md"))) {
  const src = readFileSync(new URL(file, blogDir), "utf8");
  const date = src.match(/^updatedDate:\s*(.+)$/m)?.[1] ?? src.match(/^pubDate:\s*(.+)$/m)?.[1];
  if (!date) continue;
  const d = new Date(date.trim().replace(/^["']|["']$/g, ""));
  if (Number.isNaN(d.valueOf())) continue;
  blogDates.set(`/blog/${file.replace(/\.md$/, "")}/`, d);
}

// Sitemap lastmod for non-article pages. Update a page's date only when its content changes meaningfully.
const pageDates = {
  "/": "2026-12-14",
  "/disclaimer/": "2026-12-14",
};
// The structured data of every other page was corrected on 2026-12-27 (trailing-slash URLs),
// so those pages are never reported as older than this.
const siteUpdated = "2026-12-27";
const lastmodFor = (path) => {
  if (pageDates[path]) return pageDates[path];
  const post = blogDates.get(path)?.toISOString().slice(0, 10) ?? siteUpdated;
  return post > siteUpdated ? post : siteUpdated;
};

// Canonical URL strategy: https, non-www, trailing slash (e.g. https://sortstoolstack.in/blog/).
export default defineConfig({
  site: "https://sortstoolstack.in",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [
    sitemap({
      filter: (page) => !page.includes("/404"),
      serialize(item) {
        const rawPath = new URL(item.url).pathname;
        const path = rawPath.endsWith("/") ? rawPath : `${rawPath}/`;
        item.url = `https://sortstoolstack.in${path}`;
        item.lastmod = lastmodFor(path);
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
