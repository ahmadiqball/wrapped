<script lang="ts">
	import type { StravaStats } from '../types';
	import { columnsFor, grid } from '../ui/draw';
	import { km, metres } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const H = 1000;
	const routes = $derived(
		stats.activities
			.filter((a) => a.route)
			.sort((a, b) => b.distance - a.distance)
			.slice(0, 160)
	);
	const cols = $derived(columnsFor(routes.length, 916, H - 20));
	const paths = $derived(
		grid(routes, { x: 10, y: 10, w: 916, h: H - 20 }, cols, 26, 3.4).map(({ d, width }) => ({
			d,
			width
		}))
	);
</script>

<Sticker
	{paths}
	height={H}
	title="{routes.length} routes in {stats.year}"
	line="{km(stats.distance)}{stats.climb >= 100 ? `, ${metres(stats.climb)} climbed` : ''}"
/>
