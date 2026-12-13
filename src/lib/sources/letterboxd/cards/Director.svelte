<!-- B: the director you kept coming back to, their films as poster strips. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import { fitFont, listOf, topDirector, withPosters, words } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();
	const top = $derived(topDirector(stats)!);
	const shown = $derived(withPosters(stats, top.films).slice(0, 6));
</script>

<div class="bleed" style="--hero-h: 1200px">
	<div class="hero strips">
		{#each shown as f (f.key)}<Poster
				{stats}
				film={f}
				class="strip moves"
				position="center 20%"
			/>{/each}
	</div>
</div>

<p class="label" data-enter>Your director</p>
<h1
	class="head"
	data-enter
	style="--enter-i: 1"
	style:font-size="{fitFont(top.name, 1800, 128, 0.52)}px"
>
	{top.name}
</h1>
<p class="meta" data-enter style="--enter-i: 2">
	{words(top.films.length)[0].toUpperCase() + words(top.films.length).slice(1)} films this year:
	{#if top.films.length <= 4}
		{listOf(top.films.map((f) => f.name))}.
	{:else}
		{listOf([...top.films.slice(0, 3).map((f) => f.name), `${top.films.length - 3} more`])}.
	{/if}
</p>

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
</style>
