# Fixtures

- `goodreads-sample.csv`: a **synthetic** Goodreads export, not anyone's real library. Real book
  titles, authors and ISBNs (so covers load), but the ratings, dates, shelves and reviews are made up
  to exercise every card and every parsing quirk: `="…"` ISBNs, an empty ISBN, read books with no
  `Date Read`, an unrated read book (`My Rating` 0), an empty page count, books from other years and
  other shelves, quoted fields with commas. Book Ids start at 9000001 to make that obvious. It also
  powers the "Try a sample library" button on `/goodreads`.

- `letterboxd-sample/`: a **synthetic** Letterboxd export, laid out like the unzipped export
  (`diary.csv`, `watched.csv`, `ratings.csv`, `likes/films.csv`, `watchlist.csv`, `profile.csv`).
  Real film titles and release years (so posters and details load), but every watch date,
  rating, rewatch, like and tag is made up. Letterboxd URIs are `https://boxd.it/SAMPLE…` and
  the username is `sample-viewer` to make that obvious. It has 44 diary entries in 2026 (one film
  twice, seven rewatches, one unrated, half-star ratings) plus a few from 2025. Column names
  follow the export as commonly documented; check them against a real export when one arrives.

- `strava-sample/`: a **synthetic** Strava archive: `activities.csv` (written by `generate.mjs`) and
  `routes.txt` (written by `routes.mjs`). The training is made up; the routes are computer-drawn
  loops along real streets and trails around Barcelona, Montserrat, San Sebastián and Valencia, and
  nobody ran them. Street data © OpenStreetMap contributors (ODbL). Activity ids start at 9000001.
  Times are meant as they read, so the page shifts them to the viewer's time zone.

Real exports from the owner, once anonymised, go next to it.
