/** The year's headline facts, shared by the two recap cards (the list and the ticket). */
import type { LetterboxdStats } from '../types';
import { genres, hoursWatched, monthName, topDirector } from './derive';
import { viewerType } from './type';

export function recap(s: LetterboxdStats) {
	return {
		best: s.top[0] ?? null,
		top: s.top.slice(0, 5),
		films: s.films.length,
		hours: hoursWatched(s),
		average: s.averageRating,
		director: topDirector(s),
		genres: genres(s)
			.slice(0, 3)
			.map((g) => g.name.replace(/\b\p{L}/gu, (c) => c.toUpperCase())),
		month: s.busiestMonth !== null ? monthName(s.busiestMonth) : null,
		type: viewerType(s).name
	};
}
