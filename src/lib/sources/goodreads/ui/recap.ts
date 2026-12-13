/** The year's headline facts, shared by the two recap cards (the list and the library card). */
import type { GoodreadsStats } from '../types';
import { monthName } from './layout';
import { readerType } from './type';

export function recap(s: GoodreadsStats) {
	return {
		best: s.top[0] ?? s.books[0] ?? null,
		top: s.top.slice(0, 5),
		books: s.count,
		pages: s.pages.total,
		hours: Math.round(s.pages.total / 60),
		average: s.averageRating,
		author: s.topAuthor,
		longest: s.pages.longest,
		month: s.busiestMonth !== null ? monthName(s.busiestMonth) : null,
		type: readerType(s).name
	};
}
