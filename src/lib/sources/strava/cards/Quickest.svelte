<!-- The quickest whole run of about 10 km (or 5 km), on its own map. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { quickest, quickRun } from '../facts';
	import { clockTime, pace } from '../ui/format';
	import Solo from '../ui/Solo.svelte';

	let { stats }: CardProps<StravaStats> = $props();
	const { km, run } = $derived(quickRun(stats)!);
	const five = $derived(km === 10 ? quickest(stats, 5000) : null);
</script>

<Solo
	activity={run}
	map={stats.maps.fastest}
	title="{km} km in {clockTime(run.moving)}"
	what="Your quickest {km} km run"
	facts={[
		{ label: 'Pace', value: pace(run) },
		...(five
			? [
					{ label: 'Quickest 5 km', value: clockTime(five.moving) },
					{ label: '5 km pace', value: pace(five) }
				]
			: [])
	]}
/>
