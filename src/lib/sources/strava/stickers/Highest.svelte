<script lang="ts">
	import type { StravaStats } from '../types';
	import { fit } from '../ui/draw';
	import { clockTime, dayOf, km, metres } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const a = $derived(stats.highest!);
</script>

<Sticker
	paths={a.route ? [fit(a.route, { x: 10, y: 10, w: 916, h: 500 })] : []}
	title={a.name}
	line="My biggest climb, {dayOf(a.start)}"
	facts={[
		{ label: 'Climbed', value: metres(a.climb) },
		{ label: 'Distance', value: km(a.distance) },
		{ label: 'Moving', value: clockTime(a.moving) }
	]}
/>
