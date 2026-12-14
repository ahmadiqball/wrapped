<!-- Who you were this year: a persona with its reason, and where you sit on five scales. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { personas } from '../persona';
	import Scales from '../ui/Scales.svelte';
	import Facts from '../ui/Facts.svelte';
	import { photosFor } from '../ui/look';
	import Scene from '../ui/Scene.svelte';

	let { stats, year }: CardProps<StravaStats> = $props();
	const all = $derived(personas(stats));
	const also = $derived(all.slice(1, 3).map((p) => p.name.replace(/^The /, '')));
</script>

<Scene
	src={photosFor(stats).persona}
	shade={[
		[0.66, 0],
		[0.6, 25],
		[0.68, 50],
		[0.9, 66],
		[0.95, 80],
		[0.85, 100]
	]}
/>
<div class="at"><Scales {stats} /></div>
<Facts title={all[0].name} line={all[0].why} aside="Your {year} persona">
	{#snippet extra()}
		{#if also.length}<br />Also a bit of: {also.join(', ')}{/if}
	{/snippet}
</Facts>

<style>
	.at {
		position: absolute;
		top: calc(400px - var(--body-top));
		left: 0;
		right: 0;
	}
</style>
