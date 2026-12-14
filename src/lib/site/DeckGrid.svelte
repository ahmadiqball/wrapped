<!-- Every card as a thumbnail: tap to open it in the Stories, hide it, or save just that one. -->
<script lang="ts" generics="Stats">
	import CardFrame from '#lib/core/CardFrame.svelte';
	import SaveDialog from '#lib/core/SaveDialog.svelte';
	import SavedNote from '#lib/core/SavedNote.svelte';
	import ScaledCard from '#lib/core/ScaledCard.svelte';
	import { createPngCache } from '#lib/core/export.ts';
	import { canRecordVideo, createVideoCache } from '#lib/core/video.ts';
	import type { CardFile } from '#lib/core/share.ts';
	import type { CardDef, Deck } from '#lib/core/types.ts';

	interface Props {
		deck: Deck<Stats>;
		/** Every card the data allows, hidden or not. */
		shelf: CardDef<Stats>[];
		/** The cards in the Stories, in order. */
		cards: CardDef<Stats>[];
		hidden: string[];
		/** Gets the card's position in `cards`. */
		onopen: (index: number) => void;
		ontoggle: (id: string) => void;
	}

	let { deck, shelf, cards, hidden, onopen, ontoggle }: Props = $props();

	let thumbW = $state(0);
	const pngs = $derived(createPngCache(deck));
	const videos = $derived(createVideoCache(deck));
	let canVideo = $state<boolean | null>(null);
	$effect(() => {
		void canRecordVideo().then((ok) => (canVideo = ok));
	});

	let saving = $state<number | null>(null);
	let saved = $state.raw<CardFile[]>([]);

	const indexOf = (id: string) => cards.findIndex((c) => c.id === id);
</script>

<ul class="deck grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
	{#each shelf as card, i (card.id)}
		{@const Card = card.component}
		{@const off = hidden.includes(card.id)}
		<li class="relative" class:off>
			<button
				type="button"
				bind:clientWidth={thumbW}
				class="thumb block w-full overflow-hidden rounded-2xl"
				onclick={() => {
					if (off) ontoggle(card.id);
					else onopen(indexOf(card.id));
				}}
				aria-label={off ? `Show card ${i + 1} again: ${card.id}` : `Open card ${i + 1}: ${card.id}`}
			>
				<ScaledCard scale={thumbW / 1080}>
					<CardFrame theme={deck.theme} year={deck.year}>
						<Card stats={deck.stats} year={deck.year} />
					</CardFrame>
				</ScaledCard>
			</button>
			<button
				type="button"
				class="hide"
				aria-pressed={off}
				disabled={!off && cards.length <= 1}
				onclick={() => ontoggle(card.id)}
			>
				{off ? 'Show' : 'Hide'}
			</button>
			{#if !off}
				<button
					type="button"
					class="save"
					aria-label="Save card {i + 1}: {card.id}"
					onclick={() => {
						saved = [];
						saving = indexOf(card.id);
					}}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14" />
					</svg>
					Save
				</button>
			{/if}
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
	/* Hide/Show pill on each card; a hidden card stays in the grid, faded, to bring back. */
	.hide,
	.save {
		position: absolute;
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
	.hide {
		top: 10px;
	}
	.save {
		bottom: 10px;
		display: flex;
		align-items: center;
		gap: 5px;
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
	.save:hover,
	.hide:hover {
		background: var(--color-sun);
	}
	.hide:disabled {
		display: none;
	}
	.off .thumb {
		opacity: 0.35;
		filter: grayscale(1);
	}
	.off .hide {
		background: var(--color-sun);
	}
	@media (prefers-reduced-motion: reduce) {
		.thumb {
			transition: none;
		}
	}
</style>
