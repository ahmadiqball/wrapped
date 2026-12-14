<!--
	A see-through picture to lay over your own photo: routes drawn in orange with a few words
	under them. No background, so a soft shadow keeps it readable on bright photos.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Fact } from './fact';
	import Facts from './Facts.svelte';

	interface Props {
		/** SVG paths, already sized for a 936-wide drawing. */
		paths?: { d: string; width?: number }[];
		height?: number;
		/** Something other than plain routes, drawn in the same space. */
		art?: Snippet;
		/** The same for a drawing made of words and bars. */
		block?: Snippet;
		title: string;
		line?: string;
		facts?: Fact[];
	}

	let { paths = [], height = 520, art, block, title, line, facts = [] }: Props = $props();
</script>

<div class="sticker">
	{#if art}
		<svg width="936" {height} viewBox="0 0 936 {height}">{@render art()}</svg>
	{:else if block}
		<div class="block">{@render block()}</div>
	{:else if paths.length}
		<svg width="936" {height} viewBox="0 0 936 {height}">
			{#each paths as p, i (i)}<path
					class="under"
					d={p.d}
					stroke-width={(p.width ?? 6) + 8}
				/>{/each}
			{#each paths as p, i (i)}<path d={p.d} stroke-width={p.width ?? 6} />{/each}
		</svg>
	{/if}
	<Facts {title} {line} {facts} />
	<p>Strava</p>
</div>

<style>
	.sticker {
		box-sizing: border-box;
		width: 1080px;
		padding: 40px 72px;
		--card-muted: #fff;
		--st-orange: #ff6a2b;
		--st-white: #e9ebf0;
		--card-bg: #0b0b0d;
		--off: rgb(255 255 255 / 0.9);
		font-family: 'Inter Tight Variable', Arial, sans-serif;
		color: #fff;
		text-shadow:
			0 0 28px rgb(0 0 0 / 0.55),
			0 0 10px rgb(0 0 0 / 0.5),
			0 1px 3px rgb(0 0 0 / 0.6);
	}
	/* Thin small print gets lost on a busy photo. */
	.sticker :global(:is(.facts p, dt)) {
		font-weight: 500;
	}
	svg {
		display: block;
		margin-bottom: 44px;
	}
	path:not(:global(.ribbon *)) {
		fill: none;
		stroke: var(--st-orange);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.block {
		margin-bottom: 52px;
	}
	.under {
		stroke: #000;
		opacity: 0.24;
	}
	p {
		margin-top: 28px;
		font-size: 25px;
		font-weight: 700;
		color: var(--st-orange);
	}
</style>
