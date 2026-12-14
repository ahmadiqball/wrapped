<!-- The activity with the most climbing, on its own map. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { clockTime, km, metres } from '../ui/format';
	import Solo from '../ui/Solo.svelte';

	let { stats }: CardProps<StravaStats> = $props();
	const a = $derived(stats.highest!);
</script>

<Solo
	activity={a}
	map={stats.maps.highest}
	title={a.name}
	what="Your biggest climb"
	facts={[
		{ label: 'Climbed', value: metres(a.climb) },
		{ label: 'Distance', value: km(a.distance) },
		{ label: 'Moving', value: clockTime(a.moving) }
	]}
/>
