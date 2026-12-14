<script lang="ts">
	import type { StravaStats } from '../types';
	import { hours, km, metres } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
</script>

<Sticker
	title="My {stats.year}"
	line="{stats.count} activities on {stats.activeDays} days"
	facts={[
		...(stats.distance ? [{ label: 'Distance', value: km(stats.distance) }] : []),
		{ label: 'Moving', value: hours(stats.moving) },
		...(stats.climb >= 100 ? [{ label: 'Climbed', value: metres(stats.climb) }] : [])
	]}
/>
