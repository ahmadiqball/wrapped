<script lang="ts">
	import type { StravaStats } from '../types';
	import { recordsOf } from '../facts';
	import { fit } from '../ui/draw';
	import { clockTime, dayOf, km, metres, sport } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const a = $derived(recordsOf(stats)!.far);
</script>

<Sticker
	paths={a.route ? [fit(a.route, { x: 10, y: 10, w: 916, h: 500 })] : []}
	title={a.name}
	line="My longest {sport(a.sport).one}, {dayOf(a.start)}"
	facts={[
		{ label: 'Distance', value: km(a.distance) },
		{ label: 'Moving', value: clockTime(a.moving) },
		...(a.climb >= 20 ? [{ label: 'Climbed', value: metres(a.climb) }] : [])
	]}
/>
