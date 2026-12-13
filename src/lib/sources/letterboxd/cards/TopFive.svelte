<!-- B: the five best films as poster strips across the top, ranked underneath. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import Stars from '../ui/Stars.svelte';

	import { withPosters } from '../ui/derive';

	let { stats, year }: CardProps<LetterboxdStats> = $props();
	const backdrop = $derived(withPosters(stats, stats.top));
</script>

<div class="bleed" style="--hero-h: 1000px">
	<div class="hero strips">
		{#each backdrop as f (f.key)}<Poster
				{stats}
				film={f}
				class="strip moves"
				position="center 20%"
			/>{/each}
	</div>
</div>

<p class="label" data-enter>Your top {stats.top.length} of {year}</p>
<ol class="list">
	{#each stats.top as f, i (f.key)}
		<li data-enter style="--enter-i: {i + 1}">
			<span class="rank">{i + 1}</span>
			<span class="name clamp-1">{f.name}</span>
			<Stars rating={f.rating ?? 0} size={34} />
		</li>
	{/each}
</ol>

<style>
	.strips {
		display: flex;
		gap: 8px;
	}

	.strips :global(.strip) {
		flex: 1;
		height: 100%;
	}

	:global(.animate) .strips :global(.strip) {
		animation: lb-reel 7s ease-in-out infinite alternate;
	}

	:global(.animate) .strips :global(.strip:nth-child(even)) {
		animation-direction: alternate-reverse;
		animation-duration: 8s;
	}

	:global(.animate) .strips :global(.strip:nth-child(3n)) {
		animation-delay: -2.5s;
	}

	.list {
		display: flex;
		flex-direction: column;
	}

	li {
		display: flex;
		align-items: center;
		gap: 28px;
		padding: 22px 0;
		border-top: 2px solid rgb(255 255 255 / 0.12);
	}

	.rank {
		width: 44px;
		font: 800 48px/1 var(--font-display);
		color: var(--lb-green);
	}

	.name {
		flex: 1;
		font: 800 54px/1.1 var(--font-display);
		letter-spacing: -0.02em;
	}
</style>
