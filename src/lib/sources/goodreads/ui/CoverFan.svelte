<!--
	Covers fanned out like a hand of cards, pivoting on a point below the middle cover.
	With `leadFirst`, the first book sits in the middle and on top, the rest alternate out
	to either side (for a ranked list); otherwise they fan left to right in order.
-->
<script lang="ts">
	import type { BookRef } from '../types';
	import Cover from './Cover.svelte';

	interface Props {
		books: BookRef[];
		covers: Record<string, string>;
		width: number;
		/** Degrees between neighbouring covers. */
		step?: number;
		leadFirst?: boolean;
	}

	let { books, covers, width, step = 8, leadFirst = false }: Props = $props();

	const height = $derived(Math.round(width * 1.5));
	const RADIUS = 2.4; // pivot distance below the cover's top, in cover heights

	const placed = $derived.by(() => {
		const n = books.length;
		return books.map((book, i) => {
			// Slot from -(n-1)/2 to (n-1)/2. Lead-first: 0, -1, +1, -2, +2…
			const slot = leadFirst
				? i === 0
					? 0
					: (i % 2 ? -1 : 1) * Math.ceil(i / 2)
				: i - (n - 1) / 2;
			return { book, angle: slot * step, z: leadFirst ? n - i : i };
		});
	});

	// Room for the outermost covers: their sideways swing and the drop at the edges.
	const maxAngle = $derived((Math.max(books.length - 1, 0) / 2) * step);
	const rad = $derived((maxAngle * Math.PI) / 180);
	const boxW = $derived(
		Math.ceil(width + 2 * (RADIUS * height * Math.sin(rad) + height * Math.sin(rad)))
	);
	const boxH = $derived(
		Math.ceil(height + RADIUS * height * (1 - Math.cos(rad)) + width * Math.sin(rad))
	);
</script>

<div class="fan" style:width="{boxW}px" style:height="{boxH}px">
	{#each placed as p (p.book.title)}
		<div
			class="slot"
			style:left="{(boxW - width) / 2}px"
			style:z-index={p.z}
			style:transform-origin="50% {RADIUS * height}px"
			style:rotate="{p.angle}deg"
		>
			<Cover book={p.book} {covers} {width} />
		</div>
	{/each}
</div>

<style>
	.fan {
		position: relative;
		flex: none;
	}

	.slot {
		position: absolute;
		top: 0;
	}
</style>
