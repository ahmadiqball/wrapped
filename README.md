# Wrapped for anything

Turn your own data export into a year-end deck of Instagram Story cards (1080 × 1920).
Everything runs in the browser: the file is parsed, the stats are computed and the cards
are drawn and exported on your device. Your file is never uploaded, and there is no server code.
The site is prerendered to static files.

| Source     | Status                                           |
| ---------- | ------------------------------------------------ |
| Goodreads  | Ready (`/goodreads`, Library export CSV)         |
| Letterboxd | Ready (`/letterboxd`, export ZIP or `diary.csv`) |
| Strava     | Ready (`/strava`, archive ZIP)                   |

**The only network calls are for pictures, facts and a visit count.** Goodreads covers come from Open
Library by ISBN. Letterboxd posters and film details (runtime, director) come from Wikipedia
and Wikidata by title and release year, with no API key. Those services see which books or
films are looked up, never ratings, dates or anything else in the file. Strava cards show
routes on real maps: streets and town names come from [OpenFreeMap](https://openfreemap.org) and
terrain from the public [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) on
Amazon S3, with no API key. Those two see which map areas are loaded (so roughly where someone
trains), never a route or anything else in the file, and the page has a switch to turn maps off.
Each page says so next to the upload.

**Visits are counted with [GoatCounter](https://www.goatcounter.com)**, which sets no cookies:
which page was opened, and once per browser that someone made a wrap from their own file
(`people` is the total, `people-strava` and so on per deck; see `src/lib/core/count.ts`). Nothing
from anyone's file is sent, and only the live site counts.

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
5. In the viewer: tap to move on, hold to pause, swipe down to close. **Save** gives you the
   card, and **Save all** every card as a separate file. Both ask first: a still image (PNG) or a
   15-second moving video (MP4, silent). Videos are made in the browser, so they take about half a
   minute to two minutes each, and the Stories wait meanwhile. Browsers that can't encode video only
   offer images. The file downloads by itself once made. On Android the share menu then opens too; after a long
   wait, such as a video, tap **Share** in the note that appears. On an iPhone the share menu opens instead: pick **Save Image** there, since web pages
   can't write to Photos. Each card outside the Stories has its own **Save** button that works
   the same way. Tap **Hide** on a card in the deck view to leave it out of the Stories and Save all.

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

### Strava

1. On [strava.com](https://www.strava.com/settings/profile), open **Settings**, **My Account**, then
   **Get Started** under "Download or Delete Your Account".
2. Under step 2, press **Request Your Archive**. Stop there: step 3 deletes the account.
3. Strava emails a link to a ZIP. Open `/strava` on this site and choose it as it is. A bare
   `activities.csv` works too, without routes.
4. The maps are drawn first, then the Stories open. Cards the data can't fill are left out (no
   road and trail split for a cyclist, no maps without GPS).
5. Under the cards are **stickers**: see-through PNGs to put on top of your own photos. **Save**
   downloads them the same way as cards.

The first and last 200 to 400 m of every mapped route are cut off. Strava exports call road and
trail runs alike "Run", so a run counts as trail from 15 m of climbing per km. "Quickest 10 km" is the
quickest whole run of 10 to 10.8 km, not Strava's best effort inside a longer one. No export handy?
`/strava?sample` loads a made-up year in Barcelona.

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
pnpm dev            # http://localhost:5173, then /goodreads?sample, /letterboxd?sample or /strava?sample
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

## Credits

- Maps on the Strava cards: [OpenFreeMap](https://openfreemap.org) © [OpenMapTiles](https://www.openmaptiles.org/),
  data from [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, drawn with
  [MapLibre GL JS](https://maplibre.org/).
- Terrain: Mapzen terrain tiles, made from 3DEP, GMTED2010 and SRTM (courtesy of the U.S. Geological
  Survey), ETOPO1 (U.S. NOAA) and
  [regional sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Photos on the Strava cards: CC0, listed in `src/lib/sources/strava/photos/README.md`.
- Music: CC0, listed in `src/lib/site/music/README.md`.
