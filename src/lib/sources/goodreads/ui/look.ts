/**
 * A card's colours, taken from the covers it features (the way Fable tints a book page):
 * one book gets its own blurred cover as the backdrop; several get a blend of their colours.
 * Before covers arrive, or for books with no cover, Goodreads colours stand in.
 */
import type { BookRef, GoodreadsStats, Tone } from '../types';
import { alpha, luminance, mix } from './color';

const FALLBACK = ['#382110', '#3f8363', '#825445', '#00635d', '#e87400'];
const NIGHT = '#0b0907';
const CHOICE = '#ffd767';

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export interface Look {
	/** Darkened base colour under everything. */
	deep: string;
	/** Blurred cover for a one-book card. */
	blur: string | null;
	/** Soft colour blobs, as CSS colours, drawn over the base (and drifting in the viewer). */
	blobs: string[];
	/** Top-to-bottom darkening, so the text and the credit stay readable. */
	shade: string;
	/** A light accent colour that reads on the backdrop. */
	accent: string;
}

/** The colour that stands for a book: its cover's, or a Goodreads colour if it has none. */
export function colourOf(stats: Pick<GoodreadsStats, 'tones'>, book: BookRef): string {
	const tone = book.isbn13 ? stats.tones[book.isbn13] : undefined;
	return tone ? (tone.vivid ?? tone.base) : FALLBACK[hash(book.title) % FALLBACK.length];
}

export function look(stats: Pick<GoodreadsStats, 'tones'>, books: BookRef[]): Look {
	const tones = books
		.map((b) => (b.isbn13 ? stats.tones[b.isbn13] : undefined))
		.filter((t): t is Tone => t !== undefined);
	const colours = books.map((b) => colourOf(stats, b));

	const base = tones[0]?.base ?? colours[0] ?? FALLBACK[0];
	// Light covers need more darkening than dark ones to keep white type readable.
	const light = Math.min(1, luminance(base) * 2.5);
	const deep = mix(base, NIGHT, 0.55 + 0.25 * light);
	const vivid = tones.find((t) => t.vivid)?.vivid;
	const accent = vivid ? mix(vivid, '#ffffff', 0.45) : CHOICE;
	const shade = `linear-gradient(180deg, ${alpha(deep, 0.6)} 0%, ${alpha(deep, 0.25 + 0.4 * light)} 38%, ${alpha(deep, 0.9)} 100%)`;

	const single = books.length === 1 && tones[0];
	return {
		deep,
		blur: single ? tones[0].blur : null,
		// One book: two gentle lights in its own colours. Several: one blob per book, up to four.
		blobs: (single ? [vivid ?? base, base] : colours.slice(0, 4)).map((c, i) =>
			alpha(mix(c, NIGHT, 0.1), single ? 0.6 - i * 0.15 : 1)
		),
		shade,
		accent
	};
}
