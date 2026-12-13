/**
 * Largest cover size that fits `n` covers (2:3 by default) in a W × H box with the given gap.
 * Returns the column count and cover width in px.
 */
export function fitGrid(
	n: number,
	width: number,
	height: number,
	gap: number,
	aspect = 1.5,
	maxWidth = Infinity
): { cols: number; rows: number; w: number; h: number } {
	let best = { cols: 1, rows: Math.max(n, 1), w: 0, h: 0 };
	for (let cols = 1; cols <= Math.max(n, 1); cols++) {
		const rows = Math.ceil(n / cols);
		const byWidth = (width - gap * (cols - 1)) / cols;
		const byHeight = (height - gap * (rows - 1)) / rows / aspect;
		const w = Math.min(byWidth, byHeight, maxWidth);
		if (w > best.w) best = { cols, rows, w, h: w * aspect };
	}
	return { ...best, w: Math.floor(best.w), h: Math.floor(best.h) };
}

/** Font size that keeps a one-line name inside `width`, given a rough glyph width ratio. */
export function fitFont(text: string, width: number, max: number, ratio = 0.55): number {
	return Math.min(max, Math.floor(width / Math.max(text.length, 1) / ratio));
}

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

export const monthName = (i: number) => MONTHS[i];

/** Rated books grouped by stars, five first; every level is listed, even an empty one. */
export function ratingLevels<B extends { myRating: number | null }>(
	books: B[]
): { stars: number; books: B[] }[] {
	return [5, 4, 3, 2, 1].map((stars) => ({
		stars,
		books: books.filter((b) => b.myRating === stars)
	}));
}

export const fmt = (n: number) => n.toLocaleString('en-US');
