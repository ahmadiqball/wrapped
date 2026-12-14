<!-- Time per sport, as thin bars over a very dark map of home. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import SportBars from '../ui/SportBars.svelte';
	import Facts from '../ui/Facts.svelte';
	import Scene from '../ui/Scene.svelte';
	import { byType } from '../facts';
	import { MAP_CREDIT } from '../maps/tiles';
	import { hours, typeName } from '../ui/format';

	let { stats }: CardProps<StravaStats> = $props();
	const types = $derived(byType(stats));
	const top = $derived(types[0]);
	const share = $derived(Math.round((top.moving / stats.moving) * 100));
</script>

<Scene
	src={stats.maps.city}
	shade={[
		[0.86, 0],
		[0.9, 56],
		[0.94, 72],
		[0.94, 100]
	]}
/>
<div class="at"><SportBars {stats} /></div>
<Facts
	title="{share >= 50 ? 'Mostly' : 'More than anything,'} {typeName(top.type).toLowerCase()}"
	line="{share}% of your moving time"
	facts={[
		{ label: 'Sports', value: String(types.length) },
		{ label: 'Activities', value: String(stats.count) },
		{ label: 'Moving', value: hours(stats.moving) }
	]}
	credit={stats.maps.city && MAP_CREDIT}
/>

<style>
	.at {
		position: absolute;
		top: calc(290px - var(--body-top));
		left: 0;
		right: 0;
	}
</style>
