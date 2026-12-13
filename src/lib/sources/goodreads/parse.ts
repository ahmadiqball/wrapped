import Papa from 'papaparse';
import type { GoodreadsBook } from './types';

const REQUIRED = ['Title', 'Author', 'My Rating', 'Exclusive Shelf', 'Date Read'] as const;

export class NotAGoodreadsExport extends Error {
	constructor(missing: string[]) {
		super(
			`This doesn't look like a Goodreads library export (missing ${missing.map((c) => `"${c}"`).join(', ')}).`
		);
		this.name = 'NotAGoodreadsExport';
	}
}

/** Goodreads wraps ISBNs as `="9780…"` so spreadsheets keep the leading zeros. */
export function cleanIsbn(raw: string | undefined): string | null {
	const digits = (raw ?? '').replace(/[^0-9Xx]/g, '').toUpperCase();
	return digits.length > 0 ? digits : null;
}

/** `YYYY/MM/DD` (and, defensively, `YYYY-MM-DD`) to ISO, or null. */
export function cleanDate(raw: string | undefined): string | null {
	const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec((raw ?? '').trim());
	if (!m) return null;
	return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

function num(raw: string | undefined): number | null {
	const s = (raw ?? '').trim();
	if (s === '') return null;
	const n = Number(s);
	return Number.isFinite(n) ? n : null;
}

function positive(raw: string | undefined): number | null {
	const n = num(raw);
	return n !== null && n > 0 ? n : null;
}

export function parseGoodreadsCsv(text: string): GoodreadsBook[] {
	const { data, meta } = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ''), {
		header: true,
		skipEmptyLines: 'greedy'
	});

	const fields = meta.fields ?? [];
	const missing = REQUIRED.filter((c) => !fields.includes(c));
	if (missing.length > 0) throw new NotAGoodreadsExport(missing);

	return data.map((row) => ({
		title: row['Title'].trim(),
		author: row['Author'].trim(),
		isbn13: cleanIsbn(row['ISBN13']),
		myRating: positive(row['My Rating']),
		averageRating: positive(row['Average Rating']),
		pages: positive(row['Number of Pages']),
		publishedYear: positive(row['Original Publication Year']) ?? positive(row['Year Published']),
		dateRead: cleanDate(row['Date Read']),
		exclusiveShelf: row['Exclusive Shelf'].trim(),
		bookshelves: (row['Bookshelves'] ?? '')
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean),
		review: row['My Review'] ?? ''
	}));
}

export async function parse(file: File): Promise<GoodreadsBook[]> {
	return parseGoodreadsCsv(await file.text());
}
