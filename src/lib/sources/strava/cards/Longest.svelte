<!-- The furthest activity in the main outdoor sport, on its own map. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { recordsOf } from '../facts';
	import { clockTime, km, metres, sport } from '../ui/format';
	import Solo from '../ui/Solo.svelte';

	let { stats }: CardProps<StravaStats> = $props();
	const a = $derived(recordsOf(stats)!.far);
</script>

<Solo
	activity={a}
	map={stats.maps.longest}
	title={a.name}
	what="Your longest {sport(a.sport).one}"
	facts={[
		{ label: 'Distance', value: km(a.distance) },
		{ label: 'Moving', value: clockTime(a.moving) },
		...(a.climb >= 20 ? [{ label: 'Climbed', value: metres(a.climb) }] : [])
	]}
/>
