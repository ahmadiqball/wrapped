<!-- The card to post if you post one: every run of the year (or ride, if you mostly ride) in a grid, and eight numbers. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { columnsFor, grid } from '../ui/draw';
	import Facts from '../ui/Facts.svelte';
	import { recapOf } from '../ui/recap';

	let { stats }: CardProps<StravaStats> = $props();

	const BOX = { x: 72, y: 84, w: 936, h: 1112 };

	const recap = $derived(recapOf(stats));
	const routes = $derived(recap.routes);
	const cols = $derived(columnsFor(routes.length, BOX.w, BOX.h));
	const cells = $derived(
		grid(routes, BOX, cols, cols > 9 ? 22 : 28, routes.length > 100 ? 2.8 : 3.4)
	);
</script>

<svg class="bleed low" viewBox="0 0 1080 1920" width="1080" height="1920">
	{#each cells as c (c.id)}
		<path d={c.d} stroke-width={c.width} data-enter style="--enter-i: {c.row}" />
	{/each}
</svg>
<Facts title={recap.title} line={recap.line} facts={recap.facts} />

<style>
	path {
		fill: none;
		stroke: var(--st-orange);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
