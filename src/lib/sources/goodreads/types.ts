/** One row of a Goodreads library export, cleaned up. */
export interface GoodreadsBook {
	title: string;
	author: string;
	/** Digits only, or null when Goodreads has none (`=""`). */
	isbn13: string | null;
	/** 1 to 5, or null when unrated (Goodreads writes 0). */
	myRating: number | null;
	/** Community average, or null when missing. */
	averageRating: number | null;
	/** Null when the export leaves it empty. */
	pages: number | null;
	/** Original publication year, falling back to this edition's year. */
	publishedYear: number | null;
	/** ISO `YYYY-MM-DD`, or null when Goodreads has no date read. */
	dateRead: string | null;
	exclusiveShelf: string;
	bookshelves: string[];
	review: string;
}

/** The slice of a book that cards draw. */
export interface BookRef {
	title: string;
	/** Title without the trailing series note, e.g. "Mistborn: The Final Empire". */
	shortTitle: string;
	author: string;
	isbn13: string | null;
	pages: number | null;
	publishedYear: number | null;
	myRating: number | null;
	averageRating: number | null;
	dateRead: string;
}

export interface GoodreadsStats {
	year: number;
	count: number;
	/** Books on the read shelf with no Date Read at all, so no year to count them in. */
	skippedNoDate: number;
	/** Every book read this year, in reading order. */
	books: BookRef[];
	pages: {
		total: number;
		/** How many books had a page count. */
		counted: number;
		perDay: number;
		longest: BookRef | null;
		shortest: BookRef | null;
	};
	/** Books finished per month, January first. */
	months: number[];
	/** Index into `months`, or null when nothing was read. */
	busiestMonth: number | null;
	averageRating: number | null;
	favourites: BookRef[];
	/**
	 * Your best books of the year, up to five: highest rating first, ties broken by the
	 * Goodreads average, then by which you read first. Unrated books are left out.
	 */
	top: BookRef[];
	hotTake: { book: BookRef; mine: number; everyone: number; diff: number } | null;
	topAuthor: { name: string; books: BookRef[] } | null;
	timeMachine: { oldest: BookRef; newest: BookRef; span: number } | null;
	/** ISBN-13 to a data: URL. Filled in by `loadCovers`; missing means use the placeholder. */
	covers: Record<string, string>;
	/** ISBN-13 to colours taken from that cover, for cover-coloured backdrops. */
	tones: Record<string, Tone>;
}

export interface Tone {
	/** A soft, heavily blurred copy of the cover as a small JPEG data: URL. */
	blur: string;
	/** Average colour of the cover. */
	base: string;
	/** The cover's most saturated colour, or null for a greyish cover. */
	vivid: string | null;
}
