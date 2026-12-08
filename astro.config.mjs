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

export default defineConfig({
  site: "https://sortstoolstack.in",
  integrations: [
    sitemap({
      filter: (page) => !page.includes("/404"),
      serialize(item) {
        const path = new URL(item.url).pathname;
        if (blogDates.has(path)) {
          item.lastmod = blogDates.get(path).toISOString();
          item.changefreq = "monthly";
          item.priority = 0.8;
        } else if (path === "/") {
          item.lastmod = latest.toISOString();
          item.changefreq = "weekly";
          item.priority = 1.0;
        } else if (path === "/blog/") {
          item.lastmod = latest.toISOString();
          item.changefreq = "weekly";
          item.priority = 0.9;
        } else {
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
