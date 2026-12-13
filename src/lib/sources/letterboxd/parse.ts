/**
 * Letterboxd export → diary entries. Accepts the export ZIP, or just its diary.csv.
 *
 * Columns are found by name, so their order doesn't matter, and the likely variants of each
 * name are accepted ("Watched Date"/"WatchedDate", "Name"/"Title"): the export's exact headers
 * aren't publicly documented.
 */
import Papa from 'papaparse';
import { unzipSync, strFromU8 } from 'fflate';
import type { DiaryEntry } from './types';

export class NotALetterboxdExport extends Error {
	constructor(
		message = "That doesn't look like a Letterboxd export (no diary.csv with film names and dates)."
	) {
		super(message);
		this.name = 'NotALetterboxdExport';
	}
}

type Row = Record<string, string>;

function rows(text: string): Row[] {
	const { data } = Papa.parse<Row>(text.replace(/^\uFEFF/, ''), {
		header: true,
		skipEmptyLines: 'greedy',
		transformHeader: (h) => h.trim()
	});
	return data;
}

/** First non-empty value among the given column names. */
function col(row: Row, ...names: string[]): string {
	for (const n of names) {
		const v = row[n]?.trim();
		if (v) return v;
	}
	return '';
}

export const filmKey = (name: string, year: number | null) => `${name}|${year ?? ''}`;

/** "2026-03-01" or "2026/03/01" → "2026-03-01"; anything else → null. */
export function cleanDate(s: string): string | null {
	const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s.trim());
	return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
}

/** "4.5" → 4.5; empty, zero or out of range → null. */
export function cleanRating(s: string): number | null {
	const n = Number(s);
	return s.trim() && Number.isFinite(n) && n >= 0.5 && n <= 5 ? Math.round(n * 2) / 2 : null;
}

const yearOf = (s: string) => (/^\d{4}$/.test(s.trim()) ? Number(s) : null);

/** Files of an unzipped export, by path; only the file name matters ("…/likes/films.csv"). */
export function parseExport(files: Record<string, string>): DiaryEntry[] {
	const find = (suffix: string) =>
		Object.entries(files).find(([path]) => ('/' + path.toLowerCase()).endsWith('/' + suffix))?.[1];

	const diary = find('diary.csv');
	if (!diary) throw new NotALetterboxdExport();
	const diaryRows = rows(diary);
	const head = Object.keys(diaryRows[0] ?? {});
	const has = (...names: string[]) => names.some((n) => head.includes(n));
	if (diaryRows.length && !(has('Name', 'Title') && has('Watched Date', 'WatchedDate', 'Date'))) {
		throw new NotALetterboxdExport();
	}

	const likes = new Set(
		rows(find('likes/films.csv') ?? '').map((r) =>
			filmKey(col(r, 'Name', 'Title'), yearOf(col(r, 'Year')))
		)
	);
	// Current ratings, for viewings logged without one.
	const current = new Map(
		rows(find('ratings.csv') ?? '').map((r) => [
			filmKey(col(r, 'Name', 'Title'), yearOf(col(r, 'Year'))),
			cleanRating(col(r, 'Rating'))
		])
	);

	const entries: DiaryEntry[] = [];
	for (const r of diaryRows) {
		const name = col(r, 'Name', 'Title');
		const watched = cleanDate(col(r, 'Watched Date', 'WatchedDate', 'Date'));
		if (!name || !watched) continue;
		const year = yearOf(col(r, 'Year'));
		const key = filmKey(name, year);
		entries.push({
			name,
			year,
			watched,
			rating: cleanRating(col(r, 'Rating')) ?? current.get(key) ?? null,
			rewatch: /^(yes|true|1)$/i.test(col(r, 'Rewatch')),
			liked: likes.has(key),
			tags: col(r, 'Tags')
				.split(',')
				.map((t) => t.trim())
				.filter(Boolean)
		});
	}
	return entries;
}

export async function parse(file: File): Promise<DiaryEntry[]> {
	const bytes = new Uint8Array(await file.arrayBuffer());
	const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
	if (!isZip) return parseExport({ 'diary.csv': new TextDecoder().decode(bytes) });

	let unzipped: Record<string, Uint8Array>;
	try {
		unzipped = unzipSync(bytes, { filter: (f) => f.name.toLowerCase().endsWith('.csv') });
	} catch {
		throw new NotALetterboxdExport("Couldn't open that ZIP file.");
	}
	return parseExport(
		Object.fromEntries(Object.entries(unzipped).map(([p, b]) => [p, strFromU8(b)]))
	);
}
