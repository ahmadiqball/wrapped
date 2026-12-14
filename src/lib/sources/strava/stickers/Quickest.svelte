<script lang="ts">
	import type { StravaStats } from '../types';
	import { quickRun } from '../facts';
	import { fit } from '../ui/draw';
	import { clockTime, dayOf, pace } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const { km, run } = $derived(quickRun(stats)!);
</script>

<Sticker
	paths={run.route ? [fit(run.route, { x: 10, y: 10, w: 916, h: 500 })] : []}
	title="{km} km in {clockTime(run.moving)}"
	line="My quickest {km} km run, {dayOf(run.start)}"
	facts={[{ label: 'Pace', value: pace(run) }]}
/>
