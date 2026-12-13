<!--
	Fills the slate behind a counting card: every poster of the year as a faint tilted wall,
	darkest in the middle where the text sits. Films with no poster are left out of it. It
	pans slowly in the viewer.
-->
<script lang="ts">
	import type { LetterboxdStats } from '../types';
	import Poster from './Poster.svelte';
	import { withPosters } from './derive';

	let { stats }: { stats: LetterboxdStats } = $props();

	// Enough tiles to cover the card. Stepping by 7 spreads repeats apart in a small library.
	const tiles = $derived.by(() => {
		const all = withPosters(stats, stats.films);
		return all.length ? Array.from({ length: 130 }, (_, i) => all[(i * 7) % all.length]) : [];
	});
</script>

<div class="bleed wall">
	<div class="tiles moves">
		{#each tiles as f, i (i)}<Poster {stats} film={f} class="tile" label={false} />{/each}
	</div>
	<div class="shade moves"></div>
	<!-- Coloured lights: invisible in exports, they swell and wander in the viewer. -->
	<i class="light o moves"></i><i class="light g moves"></i><i class="light b moves"></i>
</div>

<style>
	.wall {
		overflow: hidden;
	}

	.shade {
		position: absolute;
		inset: 0;
		background: radial-gradient(
			ellipse 80% 65% at 50% 45%,
			rgb(20 24 28 / 0.93),
			rgb(20 24 28 / 0.78)
		);
	}

	.tiles {
		position: absolute;
		top: -420px;
		left: -360px;
		display: grid;
		grid-template-columns: repeat(10, 1fr);
		gap: 14px;
		width: 1900px;
		transform: rotate(-9deg);
	}

	.tiles :global(.tile) {
		aspect-ratio: 2 / 3;
		border-radius: 10px;
	}

	.light {
		position: absolute;
		width: 1100px;
		height: 1100px;
		border-radius: 50%;
		opacity: 0;
		mix-blend-mode: screen;
		mask-image: radial-gradient(closest-side, #000, transparent);
	}

	.o {
		top: -380px;
		left: -440px;
		background: #ff8000;
	}

	.g {
		top: 640px;
		right: -520px;
		background: #00e054;
	}

	.b {
		bottom: -460px;
		left: -300px;
		background: #40bcf4;
	}

	:global(.animate) .tiles {
		animation: pan 22s ease-in-out infinite alternate;
	}

	/* The shade lifts and settles, so the posters behind glow up and fade back. */
	:global(.animate) .shade {
		animation: shade 5s ease-in-out infinite alternate;
	}

	:global(.animate) .light {
		animation: lb-light 4.5s ease-in-out infinite alternate;
	}

	:global(.animate) .g {
		animation-duration: 5.5s;
		animation-direction: alternate-reverse;
	}

	:global(.animate) .b {
		animation-duration: 5s;
		animation-delay: -2s;
	}

	@keyframes shade {
		to {
			opacity: 0.72;
		}
	}

	@keyframes pan {
		to {
			transform: rotate(-9deg) translateY(-220px);
		}
	}
</style>
