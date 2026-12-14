<!-- The place with the most routes, on its real streets in 3D. Busier streets glow brighter. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import Facts from '../ui/Facts.svelte';
	import Scene from '../ui/Scene.svelte';
	import { distanceOf, movingOf } from '../facts';
	import { activitiesIn } from '../maps/index';
	import { MAP_CREDIT } from '../maps/tiles';
	import { hours, km } from '../ui/format';
	import { MAP } from '../ui/shades';

	let { stats }: CardProps<StravaStats> = $props();
	const place = $derived(stats.places[0]);
	const list = $derived(activitiesIn(stats, place));
</script>

<Scene src={stats.maps.city} routes={list} shade={MAP} />
<Facts
	title={place.name}
	line="Your most visited place"
	facts={[
		{ label: 'Distance', value: km(distanceOf(list)) },
		{ label: 'Routes', value: String(list.length) },
		{ label: 'Moving', value: hours(movingOf(list)) }
	]}
	credit={MAP_CREDIT}
/>
