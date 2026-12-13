# Fixtures

- `goodreads-sample.csv`: a **synthetic** Goodreads export, not anyone's real library. Real book
  titles, authors and ISBNs (so covers load), but the ratings, dates, shelves and reviews are made up
  to exercise every card and every parsing quirk: `="…"` ISBNs, an empty ISBN, read books with no
  `Date Read`, an unrated read book (`My Rating` 0), an empty page count, books from other years and
  other shelves, quoted fields with commas. Book Ids start at 9000001 to make that obvious. It also
  powers the "Try a sample library" button on `/goodreads`.

Real exports from the owner, once anonymised, go next to it.
