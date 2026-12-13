# Wrapped for anything

Turn your own data export into a year-end deck of Instagram Story cards (1080 × 1920).
Everything runs in the browser: the file is parsed, the stats are computed and the cards
are drawn and exported on your device. Nothing is uploaded, and there is no server code.
The site is prerendered to static files.

| Source     | Status                                   |
| ---------- | ---------------------------------------- |
| Goodreads  | Ready (`/goodreads`, Library export CSV) |
| Strava     | Planned (archive ZIP, then API)          |
| Letterboxd | Planned                                  |

**One network call:** Goodreads covers are looked up on Open Library by ISBN. Open Library
sees which books are requested, not ratings, dates or anything else in the file. The page
says so next to the upload.

## How to use it

### Goodreads

1. Sign in at [goodreads.com](https://www.goodreads.com/user/sign_in) in your browser.
   On a phone, use the browser, not the Goodreads app (the app can't export); if the
   page has no Export button, switch to the desktop site.
2. Open [goodreads.com/review/import](https://www.goodreads.com/review/import) and press
   **Export Library**.
3. Wait for **Your export from …** to appear under the button, then download
   `goodreads_library_export.csv`.
4. Open `/goodreads` on this site, choose that file, pick the year, and tap a card.
5. In the viewer: tap to move on, hold to pause, swipe down to close. **Share** sends the
   card to Instagram Stories (or anywhere) from a phone; **Save all** downloads every card
   as a zip.

No export handy? `/goodreads?sample` loads a sample library.

## How it works

Each source in `src/lib/sources/<id>/` is a pipeline: `parse` (file → records) →
`compute` (records → stats for a year) → optional `enrich` (e.g. covers) → `cards`
(Svelte components drawn on the shared 1080 × 1920 `CardFrame`). `src/lib/core/` holds
the frame, the story viewer, and PNG export (single card, share sheet, or a zip of all).

## Develop

```sh
pnpm install
pnpm dev            # http://localhost:5173, then /goodreads?sample for the sample library
pnpm test           # unit tests (parsers and stats)
pnpm check && pnpm lint
```

## Build and deploy

```sh
pnpm build          # static output via @sveltejs/adapter-vercel
pnpm preview        # serve the production build locally
```

Deploy by importing the repo into Vercel (framework preset: SvelteKit); no environment
variables are needed.

The sample library in `tests/fixtures/` uses real titles and covers with made-up ratings
and dates; see its README.
