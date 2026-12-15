<!-- Every card as a thumbnail: tap to open it in the Stories, or save just that one. -->
<script lang="ts" generics="Stats">
	import CardFrame from '#lib/core/CardFrame.svelte';
	import SaveDialog from '#lib/core/SaveDialog.svelte';
	import SavedNote from '#lib/core/SavedNote.svelte';
	import ScaledCard from '#lib/core/ScaledCard.svelte';
	import { createPngCache } from '#lib/core/export.ts';
	import { canRecordVideo, createVideoCache } from '#lib/core/video.ts';
	import { markThumbnails } from '#lib/core/slim.ts';
	import type { CardFile } from '#lib/core/share.ts';
	import type { CardDef, Deck } from '#lib/core/types.ts';

	interface Props {
		deck: Deck<Stats>;
		/** The cards in the Stories, in order. */
		cards: CardDef<Stats>[];
		/** Gets the card's position in `cards`. */
		onopen: (index: number) => void;
	}

	let { deck, cards, onopen }: Props = $props();

	// Pictures in these cards can be small copies; saving draws the card again at full size.
	markThumbnails();

	let thumbW = $state(0);
	const pngs = $derived(createPngCache(deck));
	const videos = $derived(createVideoCache(deck));
	let canVideo = $state<boolean | null>(null);
	$effect(() => {
		void canRecordVideo().then((ok) => (canVideo = ok));
	});

	let saving = $state<number | null>(null);
	let saved = $state.raw<CardFile[]>([]);
</script>

<ul class="deck grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
	{#each cards as card, i (card.id)}
		{@const Card = card.component}
		<li class="relative">
			<button
				type="button"
				bind:clientWidth={thumbW}
				class="thumb block w-full overflow-hidden rounded-2xl"
				onclick={() => onopen(i)}
				aria-label="Open card {i + 1}: {card.id}"
			>
				<ScaledCard scale={thumbW / 1080}>
					<CardFrame theme={deck.theme} year={deck.year}>
						<Card stats={deck.stats} year={deck.year} />
					</CardFrame>
				</ScaledCard>
			</button>
			<button
				type="button"
				class="save"
				aria-label="Save card {i + 1}: {card.id}"
				onclick={() => {
					saved = [];
					saving = i;
				}}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14" />
				</svg>
				Save
			</button>
		</li>
	{/each}
</ul>

{#if saved.length}<SavedNote files={saved} onclose={() => (saved = [])} />{/if}

{#if saving !== null}
	<SaveDialog
		{deck}
		{cards}
		only={saving}
		{pngs}
		{videos}
		{canVideo}
		onclose={(files = []) => {
			saving = null;
			saved = files;
		}}
	/>
{/if}

<style>
	/* Cards lie a little crooked on the table and straighten when you point at one. */
	.thumb {
		box-shadow: 0 14px 30px rgb(80 30 0 / 0.22);
		transition:
			transform 0.2s,
			box-shadow 0.2s;
	}
	.deck li:nth-child(odd) .thumb {
		transform: rotate(-1.5deg);
	}
	.deck li:nth-child(even) .thumb {
		transform: rotate(1.5deg);
	}
	.deck li .thumb:hover {
		transform: translateY(-6px) rotate(0deg);
		box-shadow: 0 22px 40px rgb(80 30 0 / 0.3);
	}
	.save {
		position: absolute;
		bottom: 10px;
		display: flex;
		align-items: center;
		gap: 5px;
		right: 10px;
		padding: 6px 14px;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: #fff;
		color: var(--color-ink);
		font-size: 0.8rem;
		font-weight: 700;
		box-shadow: 0 2px 0 var(--color-ink);
	}
	.save svg {
		width: 15px;
		height: 15px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.save:hover {
		background: var(--color-sun);
	}
	@media (prefers-reduced-motion: reduce) {
		.thumb {
			transition: none;
		}
	}
</style>
