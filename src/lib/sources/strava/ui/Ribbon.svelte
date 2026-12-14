<!-- A run as a 3D wall, for inside an svg. -->
<script lang="ts">
	import type { Activity } from '../types';
	import { ribbon } from './climbs';
	import type { Box } from './draw';

	let { run, box }: { run: Activity; box: Box } = $props();
	const panels = $derived(ribbon(run, box));
</script>

<g class="ribbon" stroke-linecap="round" stroke-linejoin="round">
	{#each panels as p, i (i)}
		<path d={p.wall} fill={p.color} stroke={p.color} stroke-width="1" />
		<path d={p.top} fill="none" stroke="#ffe3d3" stroke-width={box.w > 600 ? 4 : 3} />
	{/each}
</g>
