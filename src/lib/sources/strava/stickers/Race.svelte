<!-- One race as a 3D wall. `pick` says which of the top three. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { topRuns } from '../facts';
	import { finish } from '../ui/climbs';
	import { dayOf, km, metres } from '../ui/format';
	import Ribbon from '../ui/Ribbon.svelte';
	import Sticker from '../ui/Sticker.svelte';

	let { stats, pick = 0 }: { stats: StravaStats; pick?: number } = $props();
	const run = $derived(topRuns(stats.activities).list[pick]);
</script>

<Sticker
	height={560}
	title={run.name}
	line={dayOf(run.start)}
	facts={[
		{ label: run.race ? 'Finish time' : 'Time', value: finish(run) },
		{ label: 'Distance', value: km(run.distance) },
		...(run.climb >= 20 ? [{ label: 'Climbed', value: metres(run.climb) }] : [])
	]}
>
	{#snippet art()}<Ribbon {run} box={{ x: 6, y: 6, w: 924, h: 548 }} />{/snippet}
</Sticker>
