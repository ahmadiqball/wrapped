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

	const COLS = 10;
	const ROWS = 15;

	// Enough tiles to cover the card while the columns slide. Stepping by 7 spreads repeats
	// apart in a small library.
	const columns = $derived.by(() => {
		const all = withPosters(stats, stats.films);
		if (!all.length) return [];
		return Array.from({ length: COLS }, (_, c) =>
			Array.from({ length: ROWS }, (_, r) => all[((r * COLS + c) * 7) % all.length])
		);
	});
</script>

<div class="bleed wall">
	<div class="tiles">
		{#each columns as column, c (c)}
			<div class="col moves">
				{#each column as f, i (i)}<Poster {stats} film={f} class="tile" label={false} />{/each}
			</div>
		{/each}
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
		/* Even cover, a touch darker towards the edges, so the wall never shows brighter
		   at the sides than behind the content. */
		background: radial-gradient(
			ellipse 90% 75% at 50% 45%,
			rgb(20 24 28 / 0.86),
			rgb(20 24 28 / 0.94)
		);
	}

	.tiles {
		position: absolute;
		top: -760px;
		left: -360px;
		display: grid;
		grid-template-columns: repeat(10, 1fr);
		gap: 14px;
		width: 1900px;
		transform: rotate(-9deg);
	}

	.col {
		display: flex;
		flex-direction: column;
		gap: 14px;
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

	/* Neighbouring columns slide opposite ways, like reels passing each other. */
	:global(.animate) .col {
		animation: pan 7s ease-in-out infinite alternate;
	}

	:global(.animate) .col:nth-child(even) {
		animation-direction: alternate-reverse;
	}

	/* The shade lifts a little and settles, so the posters breathe without the edges flaring. */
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
			opacity: 0.9;
		}
	}

	@keyframes pan {
		from {
			transform: translateY(-260px);
		}
		to {
			transform: translateY(260px);
		}
	}
</style>
