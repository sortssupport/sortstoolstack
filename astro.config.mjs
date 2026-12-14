import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { readdirSync, readFileSync } from "node:fs";

// Map /blog/<slug>/ -> last modified date (updatedDate or pubDate) for the sitemap.
const blogDir = new URL("./src/content/blog/", import.meta.url);
const blogDates = new Map();
let latest = new Date(0);
for (const file of readdirSync(blogDir).filter((f) => f.endsWith(".md"))) {
  const src = readFileSync(new URL(file, blogDir), "utf8");
  const date = src.match(/^updatedDate:\s*(.+)$/m)?.[1] ?? src.match(/^pubDate:\s*(.+)$/m)?.[1];
  if (!date) continue;
  const d = new Date(date.trim().replace(/^["']|["']$/g, ""));
  if (Number.isNaN(d.valueOf())) continue;
  blogDates.set(`/blog/${file.replace(/\.md$/, "")}/`, d);
  if (d > latest) latest = d;
}

const defaultLastmod = (latest.valueOf() > 0 ? latest : new Date()).toISOString().slice(0, 10);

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
        if (blogDates.has(path)) {
          item.lastmod = blogDates.get(path).toISOString().slice(0, 10);
          item.changefreq = "monthly";
          item.priority = 0.8;
        } else if (path === "/") {
          item.lastmod = defaultLastmod;
          item.changefreq = "weekly";
          item.priority = 1.0;
        } else if (path === "/blog/") {
          item.lastmod = defaultLastmod;
          item.changefreq = "weekly";
          item.priority = 0.9;
        } else {
          item.lastmod = defaultLastmod;
          item.changefreq = "yearly";
          item.priority = 0.5;
        }
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
