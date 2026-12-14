<!-- The recap card without its background: every run of the year, with the numbers under it. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { columnsFor, grid } from '../ui/draw';
	import { recapOf } from '../ui/recap';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const H = 1000;
	const recap = $derived(recapOf(stats));
	const routes = $derived(recap.routes);
	const cols = $derived(columnsFor(routes.length, 916, H - 20));
	const paths = $derived(grid(routes, { x: 10, y: 10, w: 916, h: H - 20 }, cols, 26, 3.4));
</script>

<Sticker {paths} height={H} title={recap.title} line={recap.line} facts={recap.facts} />
