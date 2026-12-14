<!-- The biggest month: its routes in orange over the whole year's, with all twelve months below. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import MonthBars from '../ui/MonthBars.svelte';
	import Facts from '../ui/Facts.svelte';
	import Scene from '../ui/Scene.svelte';
	import { distanceOf } from '../facts';
	import { TERRAIN_CREDIT } from '../maps/tiles';
	import { hours, km, metres, MONTHS } from '../ui/format';

	let { stats, year }: CardProps<StravaStats> = $props();
	const m = $derived(stats.busiestMonth ?? 0);
	const list = $derived(
		stats.activities.filter((a) => a.start.startsWith(`${year}-${String(m + 1).padStart(2, '0')}`))
	);
	const routed = $derived(list.some((a) => a.route?.center));
	const top = $derived(stats.months[m]);
	const climb = $derived(list.reduce((n, a) => n + a.climb, 0));
</script>

<Scene
	src={stats.maps.month}
	routes={list}
	shade={[
		[0.5, 0],
		[0, 14],
		[0, 36],
		[0.78, 52],
		[0.94, 68],
		[0.95, 100]
	]}
/>
<div class="at"><MonthBars {stats} tall={routed ? 210 : 640} /></div>
<Facts
	title={MONTHS[m]}
	line="Your biggest month{routed ? ', with its routes in orange' : ''}"
	facts={[
		{ label: 'Moving', value: hours(top) },
		{ label: 'Activities', value: String(list.length) },
		...(distanceOf(list) ? [{ label: 'Distance', value: km(distanceOf(list)) }] : []),
		...(climb >= 100 ? [{ label: 'Climbed', value: metres(climb) }] : [])
	]}
	credit={stats.maps.month && TERRAIN_CREDIT}
/>

<style>
	.at {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(1480px - 1190px);
	}
</style>
