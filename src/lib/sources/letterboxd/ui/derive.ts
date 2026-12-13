/** Facts the cards need that depend on `enrich` (runtimes, directors), worked out on demand. */
import type { FilmDetails, FilmRef, LetterboxdStats } from '../types';

export { fitFont, fitGrid, fmt, monthName } from '../../goodreads/ui/layout';

/** Films first watched in month `m` (0-based), in order. */
export const filmsIn = (s: LetterboxdStats, m: number) =>
	s.films.filter((f) => Number(f.firstWatched.slice(5, 7)) - 1 === m);

/** Films released in a decade (e.g. 1990), in order of first viewing. */
export const filmsOfDecade = (s: LetterboxdStats, decade: number) =>
	s.films.filter((f) => f.year !== null && Math.floor(f.year / 10) * 10 === decade);

export const runtime = (s: LetterboxdStats, f: FilmRef) => s.details[f.key]?.runtime ?? null;

/**
 * Hours of film this year, every viewing counted. Films with no known runtime count as the
 * average known one. Null until at least half the films have a runtime, so a half-loaded
 * deck never shows a number that is mostly guessed.
 */
export function hoursWatched(s: LetterboxdStats): number | null {
	const known = s.films.filter((f) => runtime(s, f));
	if (!known.length || known.length < s.films.length / 2) return null;
	const avg = known.reduce((n, f) => n + runtime(s, f)!, 0) / known.length;
	const mins = s.films.reduce((n, f) => n + (runtime(s, f) ?? avg) * f.views, 0);
	return Math.round(mins / 60);
}

/** Longest and shortest films with a known runtime. */
export function extremes(s: LetterboxdStats): { longest: FilmRef; shortest: FilmRef } | null {
	const timed = s.films.filter((f) => runtime(s, f));
	if (timed.length < 2) return null;
	const sorted = [...timed].sort((a, b) => runtime(s, b)! - runtime(s, a)!);
	return { longest: sorted[0], shortest: sorted.at(-1)! };
}

/** The director with the most films this year (2+); ties go to more viewings, then earlier. */
export function topDirector(s: LetterboxdStats): { name: string; films: FilmRef[] } | null {
	const by = new Map<string, FilmRef[]>();
	for (const f of s.films) {
		for (const d of s.details[f.key]?.directors ?? []) by.set(d, [...(by.get(d) ?? []), f]);
	}
	let best: { name: string; films: FilmRef[] } | null = null;
	const views = (fs: FilmRef[]) => fs.reduce((n, f) => n + f.views, 0);
	for (const [name, films] of by) {
		if (films.length < 2) continue;
		if (
			!best ||
			films.length > best.films.length ||
			(films.length === best.films.length && views(films) > views(best.films))
		) {
			best = { name, films };
		}
	}
	return best;
}

/** "Arrival, Dune and Blade Runner 2049" */
export function listOf(names: string[]): string {
	return names.length < 2
		? (names[0] ?? '')
		: `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export const dayMonth = (iso: string) =>
	new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		timeZone: 'UTC'
	});

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Numbers up to ten in words, as prose reads better that way. */
export const words = (n: number) => SMALL[n] ?? String(n);

/**
 * For backdrops made of posters (strips, the outro wall): only the films that have a poster,
 * so a missing one never leaves a gap in the picture. If none of them has a poster yet, all
 * of them, shown as title cards. Cards where the film itself is the point (film of the year,
 * the dot charts) keep every film and use the title card instead.
 */
export function withPosters(s: LetterboxdStats, films: FilmRef[]): FilmRef[] {
	const found = films.filter((f) => f.key in s.posters);
	return found.length ? found : films;
}

/** Rated films per half star, 0.5 to 5, every step listed even when empty. */
export function ratingBuckets(s: LetterboxdStats): { rating: number; films: number }[] {
	return Array.from({ length: 10 }, (_, i) => {
		const rating = (i + 1) / 2;
		return { rating, films: s.films.filter((f) => f.rating === rating).length };
	});
}

/** Films per detail value (genre or country), most first; needs film details loaded. */
function tally(s: LetterboxdStats, pick: (d: FilmDetails) => string[]) {
	const by = new Map<string, FilmRef[]>();
	for (const f of s.films) {
		const d = s.details[f.key];
		if (!d) continue;
		for (const v of new Set(pick(d))) by.set(v, [...(by.get(v) ?? []), f]);
	}
	return [...by]
		.map(([name, films]) => ({ name, films }))
		.sort((a, b) => b.films.length - a.films.length || a.name.localeCompare(b.name));
}

export const genres = (s: LetterboxdStats) => tally(s, (d) => d.genres);
export const countries = (s: LetterboxdStats) => tally(s, (d) => d.countries);
