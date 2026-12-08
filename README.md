# SortsToolStack

Static Astro publication and product homepage for [sortstoolstack.in](https://sortstoolstack.in).

## Local development

```sh
npm install
npm run dev
```

## Production build

```sh
npm run build
npm run preview
```

Astro writes the static site to `dist/`. The build includes the sitemap, robots.txt, ads.txt, and Cloudflare Pages response headers.

## AdSense configuration

Set `PUBLIC_ADSENSE_CLIENT_ID` in the build environment to enable the AdSense script and ad slots. Set `PUBLIC_ADSENSE_SLOT_ID` (or pass a `slotId` to `AdSlot.astro`) to render a slot. With no client ID, the script and ad markup are omitted. Replace the publisher placeholder in `public/ads.txt` with the publisher ID issued by Google before serving ads.

## Cloudflare Pages deployment

Build and deploy the static output with Wrangler:

```sh
npx wrangler pages deploy ./dist --project-name sortstoolstack-root
```

The Cloudflare account must be authenticated and the Pages project must exist or be created during deployment.

## Hostinger shared hosting

Run `npm run build`, then upload the **contents** of `dist/` into `public_html` (not the `dist` folder itself). The output includes `.htaccess` for Apache/LiteSpeed redirects, clean routes, headers, and the custom `404.html` page. Make sure your upload method includes the hidden `.htaccess` file.


Shuban updated the home page