<!-- The year's climbing added up, against Everest (or something smaller). -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { heightFor } from '../facts';
	import ClimbChart from '../ui/ClimbChart.svelte';
	import { metres } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const peak = $derived(heightFor(stats.climb)!);
</script>

<Sticker
	height={890}
	title="{metres(stats.climb)} climbed"
	line="{(stats.climb / peak.height).toFixed(1)} times the height of {peak.name}"
>
	{#snippet art()}<g transform="translate(-72 -310)"><ClimbChart {stats} overlay /></g>{/snippet}
</Sticker>
