import { describe, expect, it } from 'vitest';
import { cardFileName, visibleCards } from '../../src/lib/core/deck';
import { fitScale } from '../../src/lib/core/canvas';
import type { CardDef } from '../../src/lib/core/types';

type S = { fives: number };
const stub = {} as CardDef<S>['component'];
const cards: CardDef<S>[] = [
	{ id: 'intro', component: stub },
	{ id: 'favourites', component: stub, skip: (s) => s.fives === 0 },
	{ id: 'outro', component: stub }
];

describe('visibleCards', () => {
	it('drops cards whose skip returns true and keeps order', () => {
		expect(visibleCards(cards, { fives: 0 }).map((c) => c.id)).toEqual(['intro', 'outro']);
	});

	it('keeps cards whose skip returns false', () => {
		expect(visibleCards(cards, { fives: 3 }).map((c) => c.id)).toEqual([
			'intro',
			'favourites',
			'outro'
		]);
	});
});

describe('cardFileName', () => {
	it('pads the position so files sort in deck order', () => {
		expect(cardFileName('goodreads', 2026, 2, 'pace')).toBe('goodreads-2026-03-pace.png');
	});
});

describe('fitScale', () => {
	it('fits by the tighter dimension', () => {
		expect(fitScale(540, 2000)).toBe(0.5);
		expect(fitScale(2000, 960)).toBe(0.5);
	});

	it('is 0 before the viewport is measured', () => {
		expect(fitScale(0, 0)).toBe(0);
	});
});
