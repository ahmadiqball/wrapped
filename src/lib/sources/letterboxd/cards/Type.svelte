<!-- A playful viewer type, with the number behind it and the films that prove it. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { fitFont } from '../ui/derive';
	import { viewerType } from '../ui/type';

	let { stats }: CardProps<LetterboxdStats> = $props();

	const t = $derived(viewerType(stats));
	const word = $derived(t.name.replace(/^The /, ''));
	const TILTS = [-9, 0, 9];
</script>

<Backdrop {stats} />

<div class="type">
	<p class="label" data-enter>Your viewer type</p>

	<h1 class="head" data-enter style="--enter-i: 1">
		<span class="the">The</span>
		<span class="word" style:font-size="{fitFont(word, 936, 160, 0.56)}px">{word}</span>
	</h1>

	<div class="proof" data-enter style="--enter-i: 2">
		{#each t.proof as f, i (f.key)}
			<span
				class="slot"
				style:translate="0 {Math.abs(i - (t.proof.length - 1) / 2) * 34}px"
				style:rotate="{t.proof.length === 1
					? 0
					: TILTS[i * (2 / Math.max(1, t.proof.length - 1))]}deg"
			>
				<Poster {stats} film={f} class="poster-card" style="width: 230px; height: 345px" />
			</span>
		{/each}
	</div>

	<p class="meta" data-enter style="--enter-i: 3">{t.why}</p>
</div>

<style>
	.type {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 56px;
		text-align: center;
	}

	.head {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.the {
		font-size: 80px;
		color: var(--card-muted);
	}

	.word {
		line-height: 1;
		color: var(--lb-green);
	}

	.proof {
		display: flex;
		justify-content: center;
	}

	.slot {
		margin: 0 -26px;
	}

	.slot :global(.poster-card) {
		border-radius: 14px;
		box-shadow: 0 20px 50px rgb(0 0 0 / 0.55);
	}

	.meta {
		max-width: 860px;
		text-wrap: balance;
	}
</style>
