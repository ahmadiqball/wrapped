<!-- How you rated the year, as a histogram of half stars, the way a Letterboxd profile shows it. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Stars from '../ui/Stars.svelte';
	import { fmt, ratingBuckets } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();

	const buckets = $derived(ratingBuckets(stats));
	const rated = $derived(buckets.reduce((n, b) => n + b.films, 0));
	const most = $derived(Math.max(1, ...buckets.map((b) => b.films)));
	const generous = $derived(
		rated ? buckets.filter((b) => b.rating >= 4).reduce((n, b) => n + b.films, 0) / rated : 0
	);
	const peak = $derived(buckets.reduce((a, b) => (b.films > a.films ? b : a), buckets[0]));
</script>

<Backdrop {stats} />

<div class="ratings">
	<p class="label" data-enter>How you rated</p>
	<h1 class="head" data-enter style="--enter-i: 1">
		{#if generous >= 0.75}
			Easy to please.
		{:else if generous >= 0.45}
			Fair, mostly.
		{:else}
			A tough crowd.
		{/if}
	</h1>

	<div class="chart" data-enter style="--enter-i: 2">
		<div class="bars">
			{#each buckets as b (b.rating)}
				<div class="col">
					{#if b.films}<span class="n">{b.films}</span>{/if}
					<span
						class="bar"
						class:peak={b === peak}
						style:height="{Math.max(1.5, (b.films / most) * 100)}%"
					></span>
				</div>
			{/each}
		</div>
		<div class="ends">
			<Stars rating={0.5} size={40} />
			<Stars rating={5} size={40} />
		</div>
	</div>

	<p class="meta" data-enter style="--enter-i: 3">
		{fmt(rated)} rated films, most often {peak.rating % 1 ? peak.rating.toFixed(1) : peak.rating} stars{#if stats.liked},
			and
			<b>{fmt(stats.liked)} liked</b>{/if}.
	</p>
</div>

<style>
	.ratings {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 48px;
	}

	.chart {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.bars {
		display: grid;
		grid-template-columns: repeat(10, 1fr);
		gap: 12px;
		height: 560px;
	}

	.col {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		gap: 12px;
	}

	.n {
		font: 800 34px/1 var(--font-display);
		color: var(--card-muted);
	}

	.bar {
		width: 100%;
		border-radius: 10px 10px 4px 4px;
		background: rgb(255 255 255 / 0.28);
	}

	.bar.peak {
		background: var(--lb-green);
	}

	.ends {
		display: flex;
		justify-content: space-between;
	}
</style>
