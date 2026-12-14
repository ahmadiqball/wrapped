<!-- Time per sport, as thin bars over a very dark map of home. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import Facts from '../ui/Facts.svelte';
	import Scene from '../ui/Scene.svelte';
	import { byType } from '../facts';
	import { MAP_CREDIT } from '../maps/tiles';
	import { hours, typeName } from '../ui/format';

	let { stats }: CardProps<StravaStats> = $props();
	const types = $derived(byType(stats));
	const shown = $derived(types.slice(0, 7));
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
<ul class="chart">
	{#each shown as t, i (t.type)}
		<li data-enter style="--enter-i: {i}">
			<span class="name">{typeName(t.type)}</span>
			<span class="much">
				{t.count}
				{t.count === 1 ? 'time' : 'times'}, <b>{hours(t.moving)}</b>
			</span>
			<i class:first={i === 0} style:width="{Math.max(1.2, (t.moving / top.moving) * 100)}%"></i>
		</li>
	{/each}
</ul>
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
	.chart {
		position: absolute;
		top: calc(290px - var(--body-top));
		left: 0;
		right: 0;
		display: grid;
		gap: 40px;
	}
	li {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
	}
	.name {
		font-size: 34px;
		font-weight: 500;
	}
	.much {
		font-size: 27px;
		color: var(--card-muted);
	}
	b {
		font-weight: 500;
		color: #fff;
	}
	i {
		grid-column: span 2;
		height: 12px;
		margin-top: 14px;
		border-radius: 0 4px 4px 0;
		background: #c9ced9;
	}
	.first {
		background: var(--st-orange);
	}
</style>
