<!-- B: the film watched most times this year. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import { fitFont, words } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();
	const film = $derived(stats.mostWatched!);
	const others = $derived(stats.rewatches - (film.views - 1));
</script>

<div class="bleed">
	<div class="hero"><Poster {stats} {film} class="img moves" position="center top" /></div>
</div>

<p class="label" data-enter>On repeat</p>
<h1
	class="head"
	data-enter
	style="--enter-i: 1"
	style:font-size="{fitFont(film.name, 1800, 128, 0.52)}px"
>
	{film.name}
</h1>
<p class="meta" data-enter style="--enter-i: 2">
	You watched it <b>{words(film.views)} times</b> this year.
	{#if others > 0}And {others} other {others === 1 ? 'rewatch' : 'rewatches'} besides.{/if}
</p>

<style>
	.hero :global(.img) {
		position: absolute;
		inset: 0;
	}

	:global(.animate) .hero :global(.img) {
		animation: lb-breathe 6s ease-in-out infinite alternate;
	}
</style>
