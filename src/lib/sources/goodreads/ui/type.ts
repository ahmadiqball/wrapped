/**
 * A playful reader type from the year's numbers. Each type has a test that scores how far
 * past its threshold the reader is (1 = just made it); the highest score wins, and a reader
 * who passes none is an Explorer. The `why` line always quotes the number behind the type,
 * and `proof` names the books that show it.
 */
import type { BookRef, GoodreadsStats } from '../types';

export interface ReaderType {
	name: string;
	why: string;
	proof: BookRef[];
}

const median = (xs: number[]) => {
	const s = [...xs].sort((a, b) => a - b);
	return s.length ? s[Math.floor(s.length / 2)] : null;
};

export function readerType(s: GoodreadsStats): ReaderType {
	const perBook = s.pages.counted ? s.pages.total / s.pages.counted : 0;
	const longest = [...s.books].sort((a, b) => (b.pages ?? 0) - (a.pages ?? 0));
	const oldest = [...s.books]
		.filter((b) => b.publishedYear !== null)
		.sort((a, b) => (a.publishedYear ?? 0) - (b.publishedYear ?? 0));
	const published = median(oldest.map((b) => b.publishedYear as number));
	const rated = s.books.filter((b) => b.myRating !== null);
	const byRating = [...rated].sort((a, b) => (b.myRating ?? 0) - (a.myRating ?? 0));
	const avg = s.averageRating;

	const candidates: (ReaderType & { score: number })[] = [];
	const add = (score: number, t: ReaderType) => {
		if (score >= 1) candidates.push({ ...t, score });
	};

	add(perBook / 450, {
		name: 'The Marathoner',
		why: `${Math.round(perBook)} pages a book on average. You don't do short.`,
		proof: longest.slice(0, 3)
	});
	add(s.count / 40, {
		name: 'The Speed Reader',
		why: `${s.count} books in a year. That's one every ${Math.max(1, Math.round(365 / s.count))} days.`,
		proof: s.books.slice(-3)
	});
	if (avg !== null && rated.length >= 5) {
		add((5 - avg) / (5 - 3.3), {
			name: 'The Critic',
			why: `An average of ${avg.toFixed(1)} stars. Books have to earn it with you.`,
			proof: byRating.slice(-3).reverse()
		});
		add((avg - 3) / (4.4 - 3), {
			name: 'The Cheerleader',
			why: `An average of ${avg.toFixed(1)} stars. You find the good in every book.`,
			proof: byRating.slice(0, 3)
		});
	}
	if (published !== null && s.books.length >= 5) {
		add((s.year - published) / (s.year - 1980), {
			name: 'The Time Traveller',
			why: `Half your books came out in ${published} or before.`,
			proof: oldest.slice(0, 3)
		});
	}
	if (s.topAuthor) {
		add(s.topAuthor.books.length / 4, {
			name: 'The Loyalist',
			why: `${s.topAuthor.books.length} books by ${s.topAuthor.name}. You know who you like.`,
			proof: s.topAuthor.books.slice(0, 3)
		});
	}
	if (s.hotTake) {
		add(Math.abs(s.hotTake.diff) / 1.5, {
			name: 'The Contrarian',
			why: `You gave ${s.hotTake.book.shortTitle} ${s.hotTake.mine} ${s.hotTake.mine === 1 ? 'star' : 'stars'}. Everyone else: ${s.hotTake.everyone.toFixed(1)}.`,
			proof: [s.hotTake.book]
		});
	}

	candidates.sort((a, b) => b.score - a.score);
	const best = candidates[0];
	if (best) return { name: best.name, why: best.why, proof: best.proof };
	const authors = new Set(s.books.map((b) => b.author)).size;
	return {
		name: 'The Explorer',
		why: `${authors} different ${authors === 1 ? 'author' : 'authors'} this year. Always onto something new.`,
		proof: s.top.slice(0, 3)
	};
}
