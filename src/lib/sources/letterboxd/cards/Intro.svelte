<!-- C: the year's three big numbers as the logo's three dots, then one poster dot per film. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import { fitGrid, fmt, hoursWatched } from '../ui/derive';

	let { stats, year }: CardProps<LetterboxdStats> = $props();

	const hours = $derived(hoursWatched(stats));
	const trio = $derived([
		{ n: stats.films.length, word: stats.films.length === 1 ? 'film' : 'films', c: 'orange' },
		hours !== null
			? { n: hours, word: 'hours', c: 'green' }
			: { n: stats.entries, word: 'screenings', c: 'green' },
		third()
	]);

	// The blue dot: rewatches, else hearts, else the average rating, else screenings.
	function third(): { n: number | string; word: string; c: string } {
		if (stats.rewatches > 0) return { n: stats.rewatches, word: 'rewatches', c: 'blue' };
		if (stats.liked > 0) return { n: stats.liked, word: 'hearts', c: 'blue' };
		if (stats.averageRating !== null) {
			return { n: stats.averageRating.toFixed(1), word: 'avg stars', c: 'blue' };
		}
		return { n: stats.entries, word: 'screenings', c: 'blue' };
	}
	const grid = $derived(fitGrid(stats.films.length, 936, 520, 14, 1, 110));
	const gap = $derived(Math.max(4, Math.min(18, Math.round(grid.w * 0.18))));
	// When dots hit their size cap, several column counts fit; use the widest row that does.
	const cols = $derived(
		Math.min(stats.films.length, Math.max(grid.cols, Math.floor((936 + gap) / (grid.w + gap))))
	);
</script>

<div class="centred trio" data-enter>
	{#each trio as t, i (t.word)}
		<div
			class="stat moves"
			style:background="var(--lb-{t.c})"
			style:--i={i}
			style:font-size="{String(t.n).length > 3 ? 112 : 150}px"
		>
			<b>{typeof t.n === 'number' ? fmt(t.n) : t.n}</b><small>{t.word}</small>
		</div>
	{/each}
</div>

<h1 class="head" data-enter style="--enter-i: 1">Your {year},<br />one dot per film.</h1>

<div
	class="grid"
	data-enter
	style="--enter-i: 2"
	style:grid-template-columns="repeat({cols}, {grid.w}px)"
	style:gap="{gap}px"
>
	{#each stats.films as f, i (f.key)}
		<Poster
			{stats}
			film={f}
			class="round dot moves"
			label={false}
			style="width: {grid.w}px; height: {grid.w}px; --i: {i}"
		/>
	{/each}
</div>

<style>
	.trio {
		display: flex;
	}

	.trio .stat {
		width: 360px;
		height: 360px;
		margin: 0 -36px;
	}

	:global(.animate) .trio .stat {
		animation: lb-bob 2.6s ease-in-out infinite alternate;
		animation-delay: calc(var(--i) * -1.1s);
	}

	.head {
		font-size: 92px;
		line-height: 1;
	}

	.grid {
		display: grid;
		justify-content: center;
	}

	/* A ripple runs through the dots, one after another. */
	:global(.animate) .grid :global(.dot) {
		animation: lb-pop 1.6s ease-in-out infinite alternate;
		animation-delay: calc(var(--i) * -0.13s);
	}
</style>
