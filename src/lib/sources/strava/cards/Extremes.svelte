<!--
	The year's records. Three different mountain days get a 3D map each, stacked; any other
	year gets a list of up to six records with their route shapes.
-->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { threePeaks } from '../facts';
	import { STRIPS } from '../maps/index';
	import { TERRAIN_CREDIT } from '../maps/tiles';
	import Facts from '../ui/Facts.svelte';
	import { recordRows } from '../ui/records';
	import Records from '../ui/Records.svelte';
	import Scene from '../ui/Scene.svelte';
	import Strip from '../ui/Strip.svelte';

	let { stats, year }: CardProps<StravaStats> = $props();

	const peaks = $derived(threePeaks(stats));
	const all = $derived(recordRows(stats));
</script>

{#if peaks}
	<Scene
		src={stats.maps.records}
		shade={[
			[0.45, 0],
			[0, 12],
			[0, 56],
			[1, 68],
			[1, 100]
		]}
	/>
	<div class="bleed left"></div>
	{#each all.slice(0, 3) as { label, value, a }, i (label)}
		<Strip
			top={STRIPS[i]}
			index={i}
			{label}
			title={value}
			note={a.name}
			routes={stats.maps.records ? [] : [a]}
		/>
	{/each}
	<Facts
		title="Your {year} extremes"
		line="The biggest days of your year"
		facts={all.slice(3).map(({ label, value }) => ({ label, value }))}
		credit={stats.maps.records && TERRAIN_CREDIT}
	/>
{:else}
	<Scene
		src={stats.maps.plain}
		shade={[
			[0.78, 0],
			[0.74, 40],
			[0.88, 64],
			[0.94, 100]
		]}
	/>
	<div class="at"><Records {stats} /></div>
	<Facts
		title="Your {year} extremes"
		line="{all.length} records from {stats.count} activities"
		credit={stats.maps.plain && TERRAIN_CREDIT}
	/>
{/if}

<style>
	.left {
		background: linear-gradient(90deg, rgb(9 9 12 / 0.88), rgb(9 9 12 / 0.25) 48%, transparent 70%);
	}
	.at {
		position: absolute;
		top: calc(226px - var(--body-top));
		left: 0;
		right: 0;
	}
</style>
