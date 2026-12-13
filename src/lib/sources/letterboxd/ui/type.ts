/**
 * A playful viewer type from the year's numbers. Each type has a test that scores how far
 * past its threshold the viewer is (1 = just made it); the highest score wins, and a viewer
 * who passes none is an Explorer. The `why` line always quotes the number behind the type,
 * and `proof` names the films that show it.
 */
import type { FilmRef, LetterboxdStats } from '../types';
import { topDirector } from './derive';

export interface ViewerType {
	name: string;
	why: string;
	proof: FilmRef[];
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function viewerType(s: LetterboxdStats): ViewerType {
	const n = s.films.length;
	const candidates: (ViewerType & { score: number })[] = [];
	const add = (score: number, t: ViewerType) => {
		if (score >= 1) candidates.push({ ...t, score });
	};
	const rated = [...s.films].filter((f) => f.rating !== null);
	const byRating = rated.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
	const byViews = [...s.films].sort((a, b) => b.views - a.views);
	const dated = s.films.filter((f) => f.year !== null);
	const old = dated.filter((f) => (f.year as number) < 1980);
	const fresh = s.films.filter((f) => f.year === s.year);
	const weekend = s.weekdays[5] + s.weekdays[6];
	const director = topDirector(s);

	if (s.entries >= 5) {
		add(s.rewatches / s.entries / 0.2, {
			name: 'The Rewatcher',
			why: `${s.rewatches} of your ${s.entries} screenings were rewatches. Comfort films are films too.`,
			proof: byViews.slice(0, 3)
		});
		add(weekend / s.entries / 0.5, {
			name: 'The Weekend Binger',
			why: `${Math.round((weekend / s.entries) * 100)}% of your films were on a Saturday or Sunday.`,
			proof: s.films.slice(-3)
		});
	}
	if (s.averageRating !== null && s.rated >= 5) {
		add((5 - s.averageRating) / (5 - 3), {
			name: 'The Critic',
			why: `An average of ${s.averageRating.toFixed(1)} stars. A film has to earn it with you.`,
			proof: byRating.slice(-3).reverse()
		});
		add((s.averageRating - 3) / (4.2 - 3), {
			name: 'The Easy Crowd',
			why: `An average of ${s.averageRating.toFixed(1)} stars. You find something to love in everything.`,
			proof: byRating.slice(0, 3)
		});
	}
	if (dated.length >= 5) {
		add(old.length / dated.length / 0.3, {
			name: 'The Time Traveller',
			why: `${old.length} of your films came out before 1980.`,
			proof: [...old].sort((a, b) => (a.year ?? 0) - (b.year ?? 0)).slice(0, 3)
		});
		add(fresh.length / dated.length / 0.4, {
			name: 'The Opening Night Crowd',
			why: `${fresh.length} of your films came out this year. You see them first.`,
			proof: fresh.slice(0, 3)
		});
	}
	if (s.streak) {
		add(s.streak.days / 5, {
			name: 'The Daily Viewer',
			why: `${s.streak.days} days in a row with a film. That's a habit.`,
			proof: s.films.filter((f) => f.firstWatched >= s.streak!.start).slice(0, 3)
		});
	}
	if (director) {
		add(director.films.length / 3, {
			name: 'The Auteur Fan',
			why: `${director.films.length} films by ${director.name}. You follow the director.`,
			proof: director.films.slice(0, 3)
		});
	}

	candidates.sort((a, b) => b.score - a.score);
	const best = candidates[0];
	if (best) return { name: best.name, why: best.why, proof: best.proof };
	const day = s.busiestWeekday !== null ? DAYS[s.busiestWeekday] : null;
	return {
		name: 'The Explorer',
		why: `${n} different ${n === 1 ? 'film' : 'films'}${day ? `, most often on a ${day}` : ''}. Always up for something new.`,
		proof: s.top.slice(0, 3)
	};
}
