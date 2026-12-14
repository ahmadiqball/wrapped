<!-- The year in four numbers, over a photo that suits it: a trail or a city. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import Facts from '../ui/Facts.svelte';
	import Scene from '../ui/Scene.svelte';
	import { hours, km, metres } from '../ui/format';
	import { photosFor } from '../ui/look';
	import { PHOTO } from '../ui/shades';

	let { stats, year }: CardProps<StravaStats> = $props();

	const facts = $derived([
		...(stats.distance ? [{ label: 'Distance', value: km(stats.distance) }] : []),
		{ label: 'Moving', value: hours(stats.moving) },
		...(stats.climb >= 100 ? [{ label: 'Climbed', value: metres(stats.climb) }] : []),
		...(stats.distance ? [] : [{ label: 'Activities', value: String(stats.count) }])
	]);
</script>

<Scene src={photosFor(stats).year} shade={PHOTO} />
<Facts
	title="Your {year}"
	line="{stats.count} {stats.count === 1
		? 'activity'
		: 'activities'} on {stats.activeDays} {stats.activeDays === 1 ? 'day' : 'days'}"
	{facts}
/>
