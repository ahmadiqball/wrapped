# Wrapped for anything

Turn your own data export into a year-end deck of Instagram Story cards (1080 × 1920).
Everything runs in the browser: the file is parsed, the stats are computed and the cards
are drawn and exported on your device. Nothing is uploaded, and there is no server code.
The site is prerendered to static files.

| Source     | Status                                           |
| ---------- | ------------------------------------------------ |
| Goodreads  | Ready (`/goodreads`, Library export CSV)         |
| Letterboxd | Ready (`/letterboxd`, export ZIP or `diary.csv`) |
| Strava     | Planned (archive ZIP, then API)                  |

**The only network calls are for pictures and facts.** Goodreads covers come from Open
Library by ISBN. Letterboxd posters and film details (runtime, director) come from Wikipedia
and Wikidata by title and release year, with no API key. Those services see which books or
films are looked up, never ratings, dates or anything else in the file. Each page says so
next to the upload.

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
   card to Instagram Stories (or anywhere) from a phone as a 15-second moving video (MP4,
   silent); **Save all** gives every card's video as separate files (on a phone, through the share
   sheet, so they can go straight to your photos). Videos are made in the
   browser, so they take about half a minute to two minutes each. Browsers that can't encode video
   get still PNGs instead. Tap **Hide** on a card in the deck view to leave it out of the Stories and Save all.

No export handy? `/goodreads?sample` loads a sample library.

### Letterboxd

1. Sign in at [letterboxd.com](https://letterboxd.com/sign-in/) in your browser (the
   export is on the website, not in the app).
2. Open [letterboxd.com/settings/data](https://letterboxd.com/settings/data/) and press
   **Export your data**. A ZIP downloads.
3. Open `/letterboxd` on this site and choose the ZIP as it is (no need to unzip). A bare
   `diary.csv` works too, without likes.
4. Cards appear at once; posters fill in as they're found. The hours, director and genres cards
   appear once film details have loaded.

Only diary entries count, since that's where watch dates are. No export handy?
`/letterboxd?sample` loads a sample diary.

## How it works

Each source in `src/lib/sources/<id>/` is a pipeline: `parse` (file → records) →
`compute` (records → stats for a year) → optional `enrich` (e.g. covers) → `cards`
(Svelte components drawn on the shared 1080 × 1920 `CardFrame`). `src/lib/core/` holds
the frame, the story viewer, and export: moving MP4s (`video.ts`, frame by frame with
WebCodecs and Mediabunny) or still PNGs (`export.ts`), as a single card, through the share
sheet, or all of them at once as separate files.

## Develop

```sh
pnpm install
pnpm dev            # http://localhost:5173, then /goodreads?sample or /letterboxd?sample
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
