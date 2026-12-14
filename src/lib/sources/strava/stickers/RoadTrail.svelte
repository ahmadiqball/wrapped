<!-- Road over trail, split by the same slanted line as the card. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { distanceOf, movingOf, roadAndTrail } from '../facts';
	import { hours, km } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const r = $derived(roadAndTrail(stats));
	const trailWins = $derived(r.share >= 0.5);
</script>

<Sticker
	title="{Math.round((trailWins ? r.share : 1 - r.share) * 100)}% {trailWins ? 'trail' : 'road'}"
	line="Share of my running time in {stats.year}"
>
	{#snippet block()}
		{#each [{ name: 'Road', list: r.road }, { name: 'Trail', list: r.trail }] as part, i (part.name)}
			{#if i}
				<svg width="936" height="190" viewBox="0 0 936 190"><path d="M4 180L932 10" /></svg>
			{/if}
			<div class:right={i}>
				<b>{part.name}</b>
				<p>{part.list.length} runs, {km(distanceOf(part.list))}, {hours(movingOf(part.list))}</p>
			</div>
		{/each}
	{/snippet}
</Sticker>

<style>
	svg {
		display: block;
		margin: -60px 0;
	}
	path {
		stroke: #ff6a2b;
		stroke-width: 7;
		stroke-linecap: round;
	}
	.right {
		text-align: right;
	}
	b {
		font-size: 60px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	p {
		font-size: 31px;
		font-weight: 500;
	}
</style>
