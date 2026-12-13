import type { DiaryEntry, FilmRef, LetterboxdStats } from './types';
import { filmKey } from './parse';

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/** Years with at least one diary entry, newest first. */
export function readYears(entries: DiaryEntry[]): number[] {
	return [...new Set(entries.map((e) => Number(e.watched.slice(0, 4))))].sort((a, b) => b - a);
}

/** Monday = 0 … Sunday = 6, for an ISO date. */
export function weekday(iso: string): number {
	return (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
}

const nextDay = (iso: string) =>
	new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

function argmax(counts: number[]): number | null {
	const peak = Math.max(...counts);
	return peak > 0 ? counts.indexOf(peak) : null;
}

export function compute(all: DiaryEntry[], year: number): LetterboxdStats {
	// Stable sort keeps the diary's own order for viewings on the same day.
	const entries = all
		.filter((e) => e.watched.startsWith(`${year}-`))
		.sort((a, b) => a.watched.localeCompare(b.watched));

	const byKey = new Map<string, FilmRef>();
	for (const e of entries) {
		const key = filmKey(e.name, e.year);
		const film = byKey.get(key);
		if (!film) {
			byKey.set(key, {
				key,
				name: e.name,
				year: e.year,
				rating: e.rating,
				liked: e.liked,
				firstWatched: e.watched,
				views: 1
			});
		} else {
			film.views++;
			film.rating = e.rating ?? film.rating; // latest rating wins
			film.liked ||= e.liked;
		}
	}
	const films = [...byKey.values()];
	const ref = (e: DiaryEntry) => byKey.get(filmKey(e.name, e.year))!;

	const months = Array.from({ length: 12 }, () => 0);
	const weekdays = Array.from({ length: 7 }, () => 0);
	const perDay = new Map<string, DiaryEntry[]>();
	for (const e of entries) {
		months[Number(e.watched.slice(5, 7)) - 1]++;
		weekdays[weekday(e.watched)]++;
		perDay.set(e.watched, [...(perDay.get(e.watched) ?? []), e]);
	}

	// Longest run of consecutive days; the earlier run wins a tie.
	let streak: LetterboxdStats['streak'] = null;
	const days = [...perDay.keys()];
	for (let i = 0; i < days.length;) {
		let j = i;
		while (j + 1 < days.length && days[j + 1] === nextDay(days[j])) j++;
		const length = j - i + 1;
		if (length >= 2 && length > (streak?.days ?? 0))
			streak = { days: length, start: days[i], end: days[j] };
		i = j + 1;
	}

	let busiestDay: LetterboxdStats['busiestDay'] = null;
	for (const [date, list] of perDay) {
		if (list.length >= 2 && list.length > (busiestDay?.films.length ?? 0)) {
			busiestDay = { date, films: [...new Set(list.map(ref))] };
		}
	}

	const rated = films.filter((f): f is FilmRef & { rating: number } => f.rating !== null);
	const averageRating = rated.length
		? round(rated.reduce((s, f) => s + f.rating, 0) / rated.length, 2)
		: null;

	// Films are in first-watched order and the sort is stable, so the earlier film wins a full tie.
	const top = [...rated]
		.sort((a, b) => b.rating - a.rating || Number(b.liked) - Number(a.liked))
		.slice(0, 5);

	let mostWatched: FilmRef | null = null;
	for (const f of films) if (f.views >= 2 && f.views > (mostWatched?.views ?? 0)) mostWatched = f;

	const dated = films.filter((f): f is FilmRef & { year: number } => f.year !== null);
	const decadeCounts = new Map<number, number>();
	for (const f of dated) {
		const d = Math.floor(f.year / 10) * 10;
		decadeCounts.set(d, (decadeCounts.get(d) ?? 0) + 1);
	}
	const byRelease = [...dated].sort((a, b) => a.year - b.year);

	return {
		year,
		entries: entries.length,
		rewatches: entries.filter((e) => e.rewatch).length,
		films,
		months,
		busiestMonth: argmax(months),
		weekdays,
		busiestWeekday: argmax(weekdays),
		streak,
		busiestDay,
		averageRating,
		rated: rated.length,
		liked: films.filter((f) => f.liked).length,
		top,
		mostWatched,
		decades: [...decadeCounts]
			.sort((a, b) => a[0] - b[0])
			.map(([decade, n]) => ({ decade, films: n })),
		oldest: byRelease.at(0) ?? null,
		newest: byRelease.at(-1) ?? null,
		newReleases: dated.filter((f) => f.year === year).length,
		posters: {},
		tones: {},
		details: {}
	};
}
