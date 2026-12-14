<!-- Up to three runs as 3D walls with their names and times: 1080 px wide, y 190 to 1250. -->
<script lang="ts">
	import type { Activity } from '../types';
	import { finish } from './climbs';
	import { dayOf, km, metres } from './format';
	import Ribbon from './Ribbon.svelte';

	let { runs }: { runs: Activity[] } = $props();

	/** The longest gets the width of the card; the others share the space under it. */
	const places = $derived(
		runs.length === 1
			? [{ x: 72, y: 300, w: 936, h: 620 }]
			: [
					{ x: 72, y: 190, w: 936, h: 440 },
					{ x: 72, y: 850, w: runs.length === 2 ? 936 : 440, h: 215 },
					{ x: 568, y: 850, w: 440, h: 215 }
				]
	);
</script>

<svg width="1080" height="1250" viewBox="0 0 1080 1250">
	{#each runs as run, i (run.id)}<Ribbon {run} box={places[i]} />{/each}
</svg>
{#each runs as run, i (run.id)}
	{@const at = places[i]}
	<div
		class="words"
		class:small={i}
		style:left="{at.x}px"
		style:top="{at.y + at.h + 22}px"
		style:width="{at.w}px"
		data-enter
		style="--enter-i: {i}"
	>
		<b>{run.name}</b>
		<p>{dayOf(run.start)}, {km(run.distance)}, {metres(run.climb)} up</p>
		<strong>{finish(run)}</strong>
	</div>
{/each}

<style>
	svg {
		position: absolute;
		top: 0;
		left: 0;
	}
	.words {
		position: absolute;
	}
	b {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 40px;
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.015em;
	}
	p {
		font-size: 27px;
		line-height: 1.3;
		color: var(--card-muted);
		white-space: nowrap;
	}
	strong {
		display: block;
		font-size: 46px;
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.small b {
		font-size: 33px;
	}
	.small p {
		font-size: 24px;
	}
	.small strong {
		font-size: 38px;
	}
</style>
