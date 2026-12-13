<!-- One card, unscaled, for capture. Mounted offscreen by export.ts (still) and video.ts (moving). -->
<script lang="ts" generics="Stats">
	import CardFrame from './CardFrame.svelte';
	import type { CardDef, Deck } from './types';

	interface Props {
		deck: Deck<Stats>;
		card: CardDef<Stats>;
		/** Run the card's motion (for video); still by default. */
		animate?: boolean;
	}

	let { deck, card, animate = false }: Props = $props();
	const Card = $derived(card.component);
</script>

<CardFrame theme={deck.theme} year={deck.year} {animate}>
	<Card stats={deck.stats} year={deck.year} />
</CardFrame>
