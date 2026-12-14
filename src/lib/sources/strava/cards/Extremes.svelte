<!--
	The year's records. Three different mountain days get a 3D map each, stacked; any other
	year gets a list of up to six records with their route shapes.
-->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { recordsOf, threePeaks } from '../facts';
	import { STRIPS } from '../maps/index';
	import { TERRAIN_CREDIT } from '../maps/tiles';
	import { fit } from '../ui/draw';
	import Facts from '../ui/Facts.svelte';
	import { clockTime, dayOf, km, metres, pace, sport, startOf } from '../ui/format';
	import Scene from '../ui/Scene.svelte';
	import Strip from '../ui/Strip.svelte';

	let { stats, year }: CardProps<StravaStats> = $props();

	const r = $derived(recordsOf(stats)!);
	const peaks = $derived(threePeaks(stats));
	const one = $derived(sport(r.far.sport).one);
	const all = $derived([
		{ label: `Longest ${one}`, value: km(r.far.distance), a: r.far },
		{ label: 'Longest time', value: clockTime(r.long.moving), a: r.long },
		...(r.high ? [{ label: 'Biggest climb', value: metres(r.high.climb), a: r.high }] : []),
		...(r.quick ? [{ label: 'Quickest pace', value: pace(r.quick), a: r.quick }] : []),
		...(r.early ? [{ label: `Earliest ${one}`, value: startOf(r.early), a: r.early }] : []),
		...(r.late ? [{ label: `Latest ${one}`, value: startOf(r.late), a: r.late }] : [])
	]);
	const shapes = $derived(all.some((r) => r.a.route));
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
	<ul>
		{#each all as { label, value, a }, i (label)}
			<li data-enter style="--enter-i: {i}" class:plain={!shapes}>
				<svg width="130" height="100" viewBox="0 0 130 100">
					{#if a.route}<path d={fit(a.route, { x: 3, y: 3, w: 124, h: 94 }).d} />{/if}
				</svg>
				<div>
					<b>{label}</b>
					<p>{a.name}, {dayOf(a.start, true)}</p>
				</div>
				<strong>{value}</strong>
			</li>
		{/each}
	</ul>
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
	ul {
		position: absolute;
		top: calc(226px - var(--body-top));
		left: 0;
		right: 0;
	}
	li {
		display: grid;
		grid-template-columns: 130px 1fr auto;
		gap: 46px;
		align-items: center;
		height: 172px;
	}
	.plain {
		grid-template-columns: 1fr auto;
	}
	.plain svg {
		display: none;
	}
	li + li {
		border-top: 2px solid rgb(255 255 255 / 0.12);
	}
	li div {
		min-width: 0;
	}
	path {
		fill: none;
		stroke: var(--st-orange);
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	b {
		font-size: 32px;
		font-weight: 500;
	}
	p {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 25px;
		color: var(--card-muted);
	}
	strong {
		font-size: 46px;
		font-weight: 600;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}
</style>
