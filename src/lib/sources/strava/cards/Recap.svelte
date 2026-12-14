<!-- The card to post if you post one: every route of the year in a grid, and eight numbers. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { byType, mainSport, most } from '../facts';
	import { columnsFor, grid } from '../ui/draw';
	import type { Fact } from '../ui/fact';
	import Facts from '../ui/Facts.svelte';
	import { clockTime, hours, km, metres, MONTHS, sport } from '../ui/format';

	let { stats, year }: CardProps<StravaStats> = $props();

	const BOX = { x: 72, y: 84, w: 936, h: 1112 };

	// Longest first; more than 160 would turn to dust at this size.
	const routes = $derived(
		stats.activities
			.filter((a) => a.route)
			.sort((a, b) => b.distance - a.distance)
			.slice(0, 160)
	);
	const cols = $derived(columnsFor(routes.length, BOX.w, BOX.h));
	const cells = $derived(
		grid(routes, BOX, cols, cols > 9 ? 22 : 28, routes.length > 100 ? 2.8 : 3.4)
	);
	const rest = $derived(stats.activities.filter((a) => a.route).length - routes.length);

	const facts = $derived.by((): Fact[] => {
		const main = mainSport(stats);
		const furthest = most(
			stats.activities.filter((a) => a.sport === main),
			(a) => a.distance
		);
		const longest = most(stats.activities, (a) => a.moving);
		const list: (Fact | false | null | undefined)[] = [
			stats.distance > 0 && { label: 'Distance', value: km(stats.distance) },
			{ label: 'Moving', value: hours(stats.moving) },
			stats.climb >= 100 && { label: 'Climbed', value: metres(stats.climb) },
			stats.streak && { label: 'Longest streak', value: `${stats.streak.days} days` },
			main && { label: 'Top sport', value: sport(main).doing },
			furthest && {
				label: `Longest ${sport(furthest.sport).one}`,
				value: km(furthest.distance)
			},
			stats.places[0] && { label: 'Most visited', value: stats.places[0].name },
			stats.busiestMonth !== null && {
				label: 'Biggest month',
				value: MONTHS[stats.busiestMonth]
			},
			// Stand-ins, for years where some of the above don't exist.
			longest && { label: 'Longest time', value: clockTime(longest.moving) },
			{ label: 'Sports', value: String(byType(stats).length) },
			{ label: 'Active days', value: String(stats.activeDays) }
		];
		return list.filter((f): f is Fact => !!f && f.value.length <= 13).slice(0, 8);
	});
</script>

<svg class="bleed low" viewBox="0 0 1080 1920" width="1080" height="1920">
	{#each cells as c (c.id)}
		<path d={c.d} stroke-width={c.width} data-enter style="--enter-i: {c.row}" />
	{/each}
</svg>
<Facts
	title="{routes.length} routes in {year}"
	line="{stats.count} activities on {stats.activeDays} days{rest
		? `, and ${rest} routes more than fit`
		: ''}"
	{facts}
/>

<style>
	path {
		fill: none;
		stroke: var(--st-orange);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
