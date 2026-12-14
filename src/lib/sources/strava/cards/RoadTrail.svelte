<!-- Two photos split by a slanted line: road above, trail below. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { distanceOf, most, movingOf, roadAndTrail } from '../facts';
	import Facts from '../ui/Facts.svelte';
	import { hours, km } from '../ui/format';
	import { photos } from '../ui/look';
	import Scene from '../ui/Scene.svelte';
	import { PHOTO } from '../ui/shades';
	import type { Activity } from '../types';

	let { stats }: CardProps<StravaStats> = $props();
	const { road, trail, share } = $derived(roadAndTrail(stats));
	const furthest = (l: Activity[]) => km(most(l, (a) => a.distance)?.distance ?? 0);
	const trailWins = $derived(share >= 0.5);
</script>

<div class="bleed halves">
	<img class="drift road" src={photos.streets} alt="" />
	<img class="drift trail" src={photos.mist} alt="" />
	<div class="left"></div>
	<svg width="1080" height="1920" viewBox="0 0 1080 1920">
		<path d="M-40 812L1120 606" />
	</svg>
</div>
<Scene shade={PHOTO} />

{#each [{ name: 'Road', list: road, top: 575 }, { name: 'Trail', list: trail, top: 850 }] as part, i (part.name)}
	<div class="part" style:top="calc({part.top}px - var(--body-top))">
		<div data-enter style="--enter-i: {i}">
			<b>{part.name}</b>
			<p>{part.list.length} runs, {km(distanceOf(part.list))}, {hours(movingOf(part.list))}</p>
		</div>
	</div>
{/each}

<Facts
	title="{Math.round((trailWins ? share : 1 - share) * 100)}% {trailWins ? 'trail' : 'road'}"
	line="Share of your running time. Hilly runs count as trail"
	facts={[
		{ label: 'Longest trail', value: furthest(trail) },
		{ label: 'Longest road', value: furthest(road) }
	]}
/>

<style>
	.halves {
		overflow: hidden;
	}
	img,
	.left,
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.road {
		clip-path: polygon(0 0, 100% 0, 100% 32%, 0 42%);
	}
	.trail {
		clip-path: polygon(0 42%, 100% 32%, 100% 100%, 0 100%);
		filter: brightness(0.82);
	}
	.left {
		background: linear-gradient(90deg, rgb(9 9 12 / 0.8), rgb(9 9 12 / 0.45) 40%, transparent 72%);
	}
	path {
		stroke: var(--st-orange);
		stroke-width: 6;
	}
	.part {
		position: absolute;
		left: 0;
	}
	b {
		font-size: 44px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	p {
		margin-top: 2px;
		font-size: 27px;
		color: rgb(255 255 255 / 0.85);
	}
</style>
