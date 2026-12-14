<!-- Time per sport. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { hours } from '../ui/format';
	import SportBars from '../ui/SportBars.svelte';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
</script>

<Sticker
	title="My sports in {stats.year}"
	line="{stats.count} activities, {hours(stats.moving)} moving"
>
	{#snippet block()}<SportBars {stats} />{/snippet}
</Sticker>
