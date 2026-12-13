<!-- One card, unscaled and static, for capture. Mounted offscreen by export.ts. -->
<script lang="ts" generics="Stats">
	import CardFrame from './CardFrame.svelte';
	import type { CardDef, Deck } from './types';

	interface Props {
		deck: Deck<Stats>;
		card: CardDef<Stats>;
	}

	let { deck, card }: Props = $props();
	const Card = $derived(card.component);
</script>

<CardFrame theme={deck.theme} year={deck.year}>
	<Card stats={deck.stats} year={deck.year} />
</CardFrame>
