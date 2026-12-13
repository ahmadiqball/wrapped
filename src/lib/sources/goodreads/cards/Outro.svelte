<!-- Every book of the year as a wall of covers. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import { fitGrid } from '../ui/layout';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats, year }: CardProps<GoodreadsStats> = $props();

	const GAP = 16;
	const grid = $derived(fitGrid(stats.books.length, 936, 720, GAP, 1.5, 220));
	const l = $derived(look(stats, stats.top.length ? stats.top : stats.books.slice(0, 4)));
</script>

<div class="outro" style:--accent={l.accent}>
	<Backdrop look={l} />

	<h2 class="headline" data-enter>
		That was<br /><em>{year}.</em>
	</h2>

	<div
		class="wall"
		data-enter
		style="--enter-i: 1"
		style:grid-template-columns="repeat({grid.cols}, {grid.w}px)"
		style:gap="{GAP}px"
	>
		{#each stats.books as book (book.title)}
			<Cover {book} covers={stats.covers} width={grid.w} />
		{/each}
	</div>

	<p class="caption" data-enter style="--enter-i: 2">
		{stats.count}
		{stats.count === 1 ? 'book' : 'books'}. On to the next one.
	</p>
</div>

<style>
	.outro {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 44px;
	}

	.wall {
		display: grid;
		justify-content: center;
	}
</style>
