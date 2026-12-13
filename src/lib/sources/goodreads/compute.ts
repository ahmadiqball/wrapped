import type { BookRef, GoodreadsBook, GoodreadsStats } from './types';

/** "Mistborn: The Final Empire (Mistborn, #1)" → "Mistborn: The Final Empire". */
export function shortTitle(title: string): string {
	return title.replace(/\s*\([^()]*#\s*[\d.]+\)\s*$/, '').trim() || title;
}

function isRead(book: GoodreadsBook): boolean {
	return book.exclusiveShelf === 'read';
}

/** Years that have at least one dated read book, newest first. */
export function readYears(books: GoodreadsBook[]): number[] {
	const years = new Set<number>();
	for (const b of books) if (isRead(b) && b.dateRead) years.add(Number(b.dateRead.slice(0, 4)));
	return [...years].sort((a, b) => b - a);
}

function toRef(b: GoodreadsBook & { dateRead: string }): BookRef {
	return {
		title: b.title,
		shortTitle: shortTitle(b.title),
		author: b.author,
		isbn13: b.isbn13,
		pages: b.pages,
		publishedYear: b.publishedYear,
		myRating: b.myRating,
		averageRating: b.averageRating,
		dateRead: b.dateRead
	};
}

function daysIn(year: number): number {
	return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
}

function round(n: number, places: number): number {
	const f = 10 ** places;
	return Math.round(n * f) / f;
}

export function compute(records: GoodreadsBook[], year: number): GoodreadsStats {
	const prefix = `${year}-`;
	const books = records
		.filter((b): b is GoodreadsBook & { dateRead: string } =>
			Boolean(isRead(b) && b.dateRead?.startsWith(prefix))
		)
		.map(toRef)
		.sort((a, b) => a.dateRead.localeCompare(b.dateRead));

	const skippedNoDate = records.filter((b) => isRead(b) && !b.dateRead).length;

	// Pages: books without a page count are left out of totals, not counted as zero.
	const paged = books.filter((b): b is BookRef & { pages: number } => b.pages !== null);
	const total = paged.reduce((sum, b) => sum + b.pages, 0);
	const byPages = [...paged].sort((a, b) => a.pages - b.pages);

	const months = Array.from({ length: 12 }, () => 0);
	for (const b of books) months[Number(b.dateRead.slice(5, 7)) - 1]++;
	const peak = Math.max(...months);
	const busiestMonth = peak > 0 ? months.indexOf(peak) : null;

	const rated = books.filter((b): b is BookRef & { myRating: number } => b.myRating !== null);
	const averageRating =
		rated.length > 0 ? round(rated.reduce((s, b) => s + b.myRating, 0) / rated.length, 2) : null;

	const favourites = books.filter((b) => b.myRating === 5);

	// Already in reading order, and the sort is stable, so the earlier read wins a full tie.
	const top = [...rated]
		.sort((a, b) => b.myRating - a.myRating || (b.averageRating ?? 0) - (a.averageRating ?? 0))
		.slice(0, 5);

	// Hot take: the rated book furthest from the crowd. Ties go to the earlier read.
	let hotTake: GoodreadsStats['hotTake'] = null;
	for (const b of rated) {
		if (b.averageRating === null) continue;
		const diff = round(b.myRating - b.averageRating, 2);
		if (!hotTake || Math.abs(diff) > Math.abs(hotTake.diff)) {
			hotTake = { book: b, mine: b.myRating, everyone: b.averageRating, diff };
		}
	}
	// Under a full star apart isn't much of a take.
	if (hotTake && Math.abs(hotTake.diff) < 1) hotTake = null;

	// Most-read author: needs at least two books. Ties go to whoever you read more pages of,
	// then to whoever you got to first.
	const byAuthor = new Map<string, BookRef[]>();
	for (const b of books) byAuthor.set(b.author, [...(byAuthor.get(b.author) ?? []), b]);
	const pagesOf = (list: BookRef[]) => list.reduce((s, b) => s + (b.pages ?? 0), 0);
	let topAuthor: GoodreadsStats['topAuthor'] = null;
	for (const [name, list] of byAuthor) {
		if (list.length < 2) continue;
		if (
			!topAuthor ||
			list.length > topAuthor.books.length ||
			(list.length === topAuthor.books.length && pagesOf(list) > pagesOf(topAuthor.books))
		) {
			topAuthor = { name, books: list };
		}
	}

	const dated = books
		.filter((b): b is BookRef & { publishedYear: number } => b.publishedYear !== null)
		.sort((a, b) => a.publishedYear - b.publishedYear);
	const oldest = dated.at(0);
	const newest = dated.at(-1);
	const timeMachine =
		oldest && newest && newest.publishedYear > oldest.publishedYear
			? { oldest, newest, span: newest.publishedYear - oldest.publishedYear }
			: null;

	return {
		year,
		count: books.length,
		skippedNoDate,
		books,
		pages: {
			total,
			counted: paged.length,
			perDay: Math.round(total / daysIn(year)),
			longest: byPages.at(-1) ?? null,
			shortest: byPages.length > 1 ? byPages[0] : null
		},
		months,
		busiestMonth,
		averageRating,
		favourites,
		top,
		hotTake,
		topAuthor,
		timeMachine,
		covers: {},
		tones: {}
	};
}
