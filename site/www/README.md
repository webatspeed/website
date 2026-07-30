# Web at Speed — Corporate Website

Static site. No framework at runtime: four HTML pages (plus folder copies of the
two legal pages), one built stylesheet, one vendored one, ~50 lines of inline vanilla JS and two small scripts. Nothing is
fetched from a third-party host. Total deployable payload ~1.2 MB, of which
~440 KB is fonts and only the two Font Awesome faces actually in use (~270 KB)
are ever downloaded by a visitor. Brand logos (the tech-stack tiles, the AWS
mark in the Cloud section) are inlined `<svg>` markup instead of a font or image,
so they cost no extra request at all.

## Setup

```bash
npm install
```

## Daily loop

```bash
npm run watch                  # terminal 1 — rebuilds assets/app.css on save
python3 -m http.server 8000    # terminal 2 — any static server works
```

Edit any of the HTML files or `src/app.css` and refresh.

## Deploy

```bash
npm run deploy                  # build, sync to S3, invalidate CloudFront — one command
```

Runs `deploy.sh`: `npm run build`, then `aws s3 sync` with the excludes below, then a
CloudFront invalidation. Needs AWS credentials for the `webatspeed` account.

## Layout

```
index.html            the landing page — source of truth, edit directly
imprint.html          Impressum (German, noindex)
privacy.html          Datenschutzerklärung (German, noindex)
404.html              error document named by the bucket's website config
imprint/index.html    copy of imprint.html, absolute asset paths — serves /imprint
privacy/index.html    copy of privacy.html, absolute asset paths — serves /privacy
src/app.css           stylesheet SOURCE — Tailwind 4 + daisyUI 5 + design tokens
assets/app.css        BUILT OUTPUT — never edit, regenerated every build
assets/theme.js       hand-written, NOT build output — light/dark selection
assets/contact.js     hand-written — fills in the e-mail and phone at runtime
assets/vendor/        VENDORED CSS — Font Awesome, do not edit
assets/fonts/         disco.ttf, Source Sans 3, the two Font Awesome faces
assets/icons/         favicons + apple-touch-icon + PWA icons
assets/images/        20 images (19 WebP, 1 SVG)
favicon.ico           at web root — browsers request /favicon.ico directly
site.webmanifest
deploy.sh             build + s3 sync + CloudFront invalidation, run via `npm run deploy`
```

**Deploy:** the four HTML files, `imprint/`, `privacy/`, `favicon.ico`,
`site.webmanifest`, `assets/`.
**Do not deploy:** `src/`, `package*.json`, `node_modules/`, `deploy.sh`, this README.

## Three rules

1. **Never edit `assets/app.css`.** It is generated and overwritten on every
   build. All CSS changes belong in `src/app.css`.

2. **Rebuild after markup changes, not just CSS changes.** Tailwind scans the
   HTML via `@source` and only emits classes it actually finds. Add `md:gap-8`
   to a div without rebuilding and the class silently does nothing. `npm run
   watch` handles this; the risk is editing HTML with no watcher running.

   A **new page needs its own `@source` line** at the top of `src/app.css`.
   Without it every class unique to that page is dropped and the page renders
   unstyled — which looks like a broken stylesheet, not a missing scan target.

3. **Deploy only the entries listed above.**

## Brand icons

The tech-stack tiles and the AWS mark in the Cloud section are inline `<svg class="h-[18px]
w-[18px]" fill="currentColor">` markup, not an icon font — `fill="currentColor"` is what makes
them follow `color:var(--tile-ink)` (or whatever colour the wrapper sets) across light/dark
theme for free. Path data comes from [Simple Icons](https://simpleicons.org) (CC0, free, no
attribution needed). Adding a 7th tile: find the slug at simpleicons.org, copy its `<path d="…">`
in, don't add a new icon font for one logo.
