<!-- B: every poster of the year as a tilted wall, fading into the sign-off. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import { withPosters } from '../ui/derive';

	let { stats, year }: CardProps<LetterboxdStats> = $props();
	// Enough tiles to cover the wall; repeat the year's films if there are few.
	const tiles = $derived.by(() => {
		const films = withPosters(stats, stats.films);
		return films.length ? Array.from({ length: 56 }, (_, i) => films[i % films.length]) : [];
	});
</script>

<div class="bleed" style="--hero-h: 1100px">
	<div class="hero">
		<div class="wall moves">
			{#each tiles as f, i (i)}<Poster {stats} film={f} class="tile" />{/each}
		</div>
	</div>
</div>

<p class="label" data-enter>That's a wrap</p>
<h1 class="head" data-enter style="--enter-i: 1">That was {year}.</h1>
<p class="meta" data-enter style="--enter-i: 2">
	{stats.films.length} films, {stats.entries} screenings{#if stats.averageRating !== null}, an
		average of {stats.averageRating.toFixed(1)} stars{/if}. See you at the movies.
</p>

<style>
	.wall {
		position: absolute;
		top: -260px;
		left: -300px;
		display: grid;
		grid-template-columns: repeat(8, 1fr);
		gap: 14px;
		width: 1700px;
		transform: rotate(-9deg);
	}

	.wall :global(.tile) {
		aspect-ratio: 2 / 3;
		border-radius: 10px;
	}

	:global(.animate) .wall {
		animation: wall-pan 18s ease-in-out infinite alternate;
	}

	@keyframes wall-pan {
		from {
			filter: brightness(0.9);
		}
		to {
			transform: rotate(-9deg) translateY(-180px);
			filter: brightness(1.2);
		}
	}
</style>
