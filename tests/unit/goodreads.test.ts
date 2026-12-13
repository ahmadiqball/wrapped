import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	NotAGoodreadsExport,
	cleanDate,
	cleanIsbn,
	parseGoodreadsCsv
} from '../../src/lib/sources/goodreads/parse';
import { compute, readYears, shortTitle } from '../../src/lib/sources/goodreads/compute';
import { readerType } from '../../src/lib/sources/goodreads/ui/type';

const csv = readFileSync(new URL('../fixtures/goodreads-sample.csv', import.meta.url), 'utf8');
const books = parseGoodreadsCsv(csv);
const byTitle = (t: string) => books.find((b) => b.title.startsWith(t))!;

describe('parse helpers', () => {
	it('strips the ="…" wrapper from ISBNs', () => {
		expect(cleanIsbn('="9780441172719"')).toBe('9780441172719');
		expect(cleanIsbn('="044117271x"')).toBe('044117271X');
		expect(cleanIsbn('=""')).toBeNull();
		expect(cleanIsbn(undefined)).toBeNull();
	});

	it('turns Goodreads dates into ISO dates', () => {
		expect(cleanDate('2026/08/06')).toBe('2026-08-06');
		expect(cleanDate('2026/8/6')).toBe('2026-08-06');
		expect(cleanDate('')).toBeNull();
	});

	it('drops series notes from titles', () => {
		expect(shortTitle('Mistborn: The Final Empire (Mistborn, #1)')).toBe(
			'Mistborn: The Final Empire'
		);
		expect(shortTitle('The Lord of the Rings (Boxed set)')).toBe(
			'The Lord of the Rings (Boxed set)'
		);
		expect(shortTitle('Piranesi')).toBe('Piranesi');
	});
});

describe('parseGoodreadsCsv', () => {
	it('reads every row', () => {
		expect(books).toHaveLength(42);
	});

	it('cleans ISBNs, ratings, pages and dates', () => {
		const phm = byTitle('Project Hail Mary');
		expect(phm).toMatchObject({
			isbn13: '9780593135204',
			myRating: 5,
			averageRating: 4.52,
			pages: 476,
			publishedYear: 2021,
			dateRead: '2026-01-04',
			exclusiveShelf: 'read'
		});
	});

	it('treats My Rating 0 as unrated and empty fields as missing', () => {
		expect(byTitle('Tomorrow, and Tomorrow').myRating).toBeNull();
		const stories = byTitle('Stories of Your Life');
		expect(stories.isbn13).toBeNull();
		expect(stories.pages).toBeNull();
		expect(byTitle('Jane Eyre').dateRead).toBeNull();
	});

	it('keeps quoted fields with commas intact', () => {
		expect(byTitle('Fourth Wing').review).toBe('Sample review text, with a comma, and "quotes".');
		expect(byTitle('The Left Hand').bookshelves).toEqual(['sci-fi', 'classics']);
	});

	it('rejects files that are not Goodreads exports', () => {
		expect(() => parseGoodreadsCsv('Name,Watched Date\nAlien,2026-01-01\n')).toThrow(
			NotAGoodreadsExport
		);
	});
});

describe('readYears', () => {
	it('lists years with dated read books, newest first', () => {
		expect(readYears(books)).toEqual([2026, 2025]);
	});
});

describe('compute', () => {
	const stats = compute(books, 2026);

	it('counts only read-shelf books dated in the year', () => {
		expect(stats.count).toBe(34);
		expect(stats.books[0].shortTitle).toBe('Project Hail Mary');
		expect(stats.books.at(-1)!.shortTitle).toBe('The Midnight Library');
		expect(compute(books, 2025).count).toBe(2);
	});

	it('reports read books skipped for having no date', () => {
		expect(stats.skippedNoDate).toBe(2);
	});

	it('totals pages, leaving out books with no page count', () => {
		expect(stats.pages.counted).toBe(33);
		expect(stats.pages.total).toBe(12_345);
		expect(stats.pages.perDay).toBe(34);
		expect(stats.pages.longest?.shortTitle).toBe('Infinite Jest');
		expect(stats.pages.shortest?.shortTitle).toBe('The Old Man and the Sea');
	});

	it('buckets books by month and finds the busiest', () => {
		expect(stats.months).toEqual([3, 2, 3, 2, 3, 4, 3, 6, 2, 3, 2, 1]);
		expect(stats.busiestMonth).toBe(7);
	});

	it('averages only rated books', () => {
		// 33 rated books; the unrated one is ignored, not counted as zero.
		expect(stats.averageRating).toBe(3.76);
	});

	it('collects 5-star books in reading order', () => {
		expect(stats.favourites.map((b) => b.shortTitle)).toEqual([
			'Project Hail Mary',
			'The Left Hand of Darkness',
			'Piranesi',
			'The Remains of the Day',
			'Exhalation',
			'James',
			'Middlemarch',
			'One Hundred Years of Solitude'
		]);
	});

	it('ranks the top five by your rating, then the Goodreads average', () => {
		// Eight 5-star books; the Goodreads average picks which five make it.
		expect(stats.top.map((b) => b.shortTitle)).toEqual([
			'Project Hail Mary',
			'James',
			'Exhalation',
			'Piranesi',
			'The Remains of the Day'
		]);
	});

	it('breaks a full tie in the top five by reading order', () => {
		const tie = (title: string, dateRead: string) => ({
			...books[0],
			title,
			myRating: 4,
			averageRating: 4,
			exclusiveShelf: 'read',
			dateRead
		});
		const s = compute([tie('Later', '2026-05-01'), tie('Earlier', '2026-02-01')], 2026);
		expect(s.top.map((b) => b.title)).toEqual(['Earlier', 'Later']);
	});

	it('finds the hot take', () => {
		expect(stats.hotTake).toMatchObject({ mine: 1, everyone: 4.53, diff: -3.53 });
		expect(stats.hotTake?.book.shortTitle).toBe('Fourth Wing');
	});

	it('finds the most-read author', () => {
		expect(stats.topAuthor?.name).toBe('Ursula K. Le Guin');
		expect(stats.topAuthor?.books).toHaveLength(4);
	});

	it('finds the oldest and newest books', () => {
		expect(stats.timeMachine?.oldest.shortTitle).toBe('Pride and Prejudice');
		expect(stats.timeMachine?.newest.shortTitle).toBe('James');
		expect(stats.timeMachine?.span).toBe(211);
	});

	it('returns empty-but-valid stats for a year with no reading', () => {
		const empty = compute(books, 2019);
		expect(empty.count).toBe(0);
		expect(empty.busiestMonth).toBeNull();
		expect(empty.hotTake).toBeNull();
		expect(empty.topAuthor).toBeNull();
		expect(empty.timeMachine).toBeNull();
		expect(empty.pages.longest).toBeNull();
		expect(empty.top).toEqual([]);
	});
});

describe('readerType', () => {
	const base = compute(books, 2026);

	it('names a type and backs it with a number and books from the year', () => {
		const t = readerType(base);
		expect(t.name).toMatch(/^The /);
		expect(t.why).toMatch(/\d/);
		for (const b of t.proof) expect(base.books).toContainEqual(b);
	});

	it('calls a long-book reader a Marathoner', () => {
		const long = {
			...base,
			averageRating: 3.6,
			topAuthor: null,
			hotTake: null,
			pages: { ...base.pages, total: 9000, counted: 12 }
		};
		expect(readerType(long).name).toBe('The Marathoner');
	});

	it('falls back to Explorer when nothing stands out', () => {
		const plain = {
			...base,
			count: 3,
			books: base.books.slice(0, 3),
			averageRating: null,
			topAuthor: null,
			hotTake: null,
			pages: { ...base.pages, total: 900, counted: 3 }
		};
		expect(readerType(plain).name).toBe('The Explorer');
	});
});
