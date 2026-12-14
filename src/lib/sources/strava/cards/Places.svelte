<!-- The top three places, each on its own map, stacked. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import Facts from '../ui/Facts.svelte';
	import Scene from '../ui/Scene.svelte';
	import { distanceOf, movingOf } from '../facts';
	import { activitiesIn, STRIPS } from '../maps/index';
	import { TERRAIN_CREDIT } from '../maps/tiles';
	import { hours, km } from '../ui/format';
	import Strip from '../ui/Strip.svelte';

	let { stats }: CardProps<StravaStats> = $props();
	const top = $derived(
		stats.places.slice(0, 3).map((p) => ({ name: p.name, list: activitiesIn(stats, p) }))
	);
	const all = $derived(top.flatMap((p) => p.list));
</script>

<Scene
	src={stats.maps.places}
	shade={[
		[0.45, 0],
		[0, 12],
		[0, 56],
		[1, 68],
		[1, 100]
	]}
/>
{#each top as p, i (p.name)}
	<Strip
		top={STRIPS[i]}
		index={i}
		title="{i + 1}&ensp;{p.name}"
		note="{p.list.length} {p.list.length === 1 ? 'route' : 'routes'}, {km(distanceOf(p.list))}"
		routes={stats.maps.places ? [] : p.list}
	/>
{/each}
<Facts
	title={top.length === 3 ? 'Your top 3 places' : 'Your two places'}
	line="Ranked by number of routes"
	facts={[
		{ label: 'Distance', value: km(distanceOf(all)) },
		{ label: 'Routes', value: String(all.length) },
		{ label: 'Moving', value: hours(movingOf(all)) }
	]}
	credit={stats.maps.places && TERRAIN_CREDIT}
/>
