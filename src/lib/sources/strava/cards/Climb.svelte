<!-- Climbing added up through the year as a mountain, against Everest (or something smaller). -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { heightFor } from '../facts';
	import ClimbChart from '../ui/ClimbChart.svelte';
	import Facts from '../ui/Facts.svelte';
	import { metres } from '../ui/format';
	import { photos } from '../ui/look';
	import Scene from '../ui/Scene.svelte';

	let { stats }: CardProps<StravaStats> = $props();

	const peak = $derived(heightFor(stats.climb)!);
	const times = $derived(stats.climb / peak.height);
</script>

<Scene
	src={photos.mountain}
	brightness={1.1}
	shade={[
		[0.5, 0],
		[0.35, 14],
		[0.3, 40],
		[0.7, 60],
		[0.92, 74],
		[0.95, 100]
	]}
/>
<svg class="bleed" viewBox="0 0 1080 1920" width="1080" height="1920"><ClimbChart {stats} /></svg>
<Facts
	title="{metres(stats.climb)} climbed"
	line="That is {times.toFixed(1)} times the height of {peak.name}"
	facts={[
		...(stats.highest ? [{ label: 'Biggest climb', value: metres(stats.highest.climb) }] : []),
		...(stats.last && stats.last.climb >= 100
			? [{ label: String(stats.last.year), value: metres(stats.last.climb) }]
			: [])
	]}
/>
