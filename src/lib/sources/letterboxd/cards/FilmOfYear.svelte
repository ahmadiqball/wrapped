<!-- B: the year's top-rated film, its poster full bleed. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import Stars from '../ui/Stars.svelte';
	import { dayMonth, fitFont } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();
	const film = $derived(stats.top[0]);
	const d = $derived(stats.details[film.key]);
</script>

<div class="bleed">
	<div class="hero"><Poster {stats} {film} class="img moves" position="center top" /></div>
</div>

<p class="label" data-enter>Film of the year</p>
<h1
	class="head"
	data-enter
	style="--enter-i: 1"
	style:font-size="{fitFont(film.name, 1800, 128, 0.52)}px"
>
	{film.name}
</h1>
<p class="meta" data-enter style="--enter-i: 2">
	{film.year}{#if d?.directors[0]}, {d.directors[0]}{/if}. First watched {dayMonth(
		film.firstWatched
	)}.
</p>
<div class="rating" data-enter style="--enter-i: 3">
	<Stars rating={film.rating ?? 0} size={78} />
	{#if film.liked}<span class="heart">♥</span>{/if}
</div>

<style>
	.hero :global(.img) {
		position: absolute;
		inset: 0;
	}

	:global(.animate) .hero :global(.img) {
		animation: lb-breathe 6s ease-in-out infinite alternate;
	}

	.rating {
		display: flex;
		align-items: center;
		gap: 26px;
		margin-top: 10px;
	}

	.heart {
		font: 900 80px/1 var(--font-display);
		color: var(--lb-orange);
	}
</style>
