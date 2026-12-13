<!-- C: a dot plot of the year, one poster dot per film in the month it was first watched. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { filmsIn, monthName, words } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();
	const m = $derived(stats.busiestMonth ?? 0);
	const columns = $derived(Array.from({ length: 12 }, (_, i) => filmsIn(stats, i)));
	const tallest = $derived(Math.max(1, ...columns.map((c) => c.length)));
	const size = $derived(
		Math.max(12, Math.min(66, Math.floor((620 - (tallest - 1) * 8) / tallest)))
	);
	const n = $derived(stats.months[m]);
	const every = $derived(Math.round(new Date(Date.UTC(stats.year, m + 1, 0)).getUTCDate() / n));
</script>

<Backdrop {stats} />

<h1 class="head centred" data-enter>{monthName(m)}<br />was a lot.</h1>
<p class="meta" data-enter style="--enter-i: 1">
	{#if every > 1}
		{n} films, one every {words(every)} days.
	{:else}
		{n} films, about one a day.
	{/if}
	Each dot is a film.
</p>

<div class="plot" data-enter style="--enter-i: 2">
	{#each columns as films, i (i)}
		<div class="col" class:peak={i === m} style:gap="{Math.min(8, size / 6)}px">
			{#each films as f (f.key)}
				<Poster
					{stats}
					film={f}
					class="round moves"
					label={false}
					style="width: {size}px; height: {size}px; flex: none"
				/>
			{/each}
			<span>{monthName(i)[0]}</span>
		</div>
	{/each}
</div>

<style>
	.head {
		font-size: 150px;
	}

	.plot {
		display: flex;
		align-items: flex-end;
		gap: 12px;
		height: 680px;
	}

	.col {
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		width: 66px;
	}

	.peak :global(.round) {
		box-shadow: 0 0 0 5px var(--lb-green);
	}

	:global(.animate) .peak :global(.round) {
		animation: lb-ring 1.4s ease-in-out infinite alternate;
	}

	span {
		order: -1;
		margin-top: 12px;
		font: 800 28px/1 var(--font-display);
		color: var(--card-muted);
	}

	.peak span {
		color: var(--lb-green);
	}
</style>
