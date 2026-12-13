import type { CardDef } from './types';

/** Cards that actually make it into the deck, in order. */
export function visibleCards<Stats>(cards: CardDef<Stats>[], stats: Stats): CardDef<Stats>[] {
	return cards.filter((card) => !card.skip?.(stats));
}

/** File name for one exported card, e.g. `goodreads-2026-03-pace.png`. */
export function cardFileName(
	slug: string,
	year: number,
	index: number,
	cardId: string,
	ext: 'png' | 'mp4' = 'png'
): string {
	return `${slug}-${year}-${String(index + 1).padStart(2, '0')}-${cardId}.${ext}`;
}
