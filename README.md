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
