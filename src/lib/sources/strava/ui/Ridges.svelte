<!-- Runs as see-through mountain ridges across the full 1080 px, each with its words on it. -->
<script lang="ts">
	import type { Activity } from '../types';
	import { finish, ridges } from './climbs';
	import { dayOf, km, metres } from './format';

	interface Props {
		runs: Activity[];
		top: number;
		bottom: number;
		height: number;
	}

	let { runs, top, bottom, height }: Props = $props();
	const id = $props.id();
	const list = $derived(ridges(runs, 1080, top, bottom));
</script>

<div class="ridges" style:height="{height}px">
	<svg width="1080" {height} viewBox="0 0 1080 {height}">
		<defs>
			<linearGradient
				id="fade-{id}"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1={top}
				x2="0"
				y2={height}
			>
				<stop offset="0" stop-color="#ff6a2b" stop-opacity=".62" />
				<stop offset=".55" stop-color="#e2500f" stop-opacity=".4" />
				<stop offset="1" stop-color="#b23a10" stop-opacity="0" />
			</linearGradient>
		</defs>
		{#each list as r (r.run.id)}
			<path d="M0 {height}L{r.line}L1080 {height}Z" fill="url(#fade-{id})" />
			<path class="line" d="M{r.line}" />
		{/each}
	</svg>
	{#each list as r, i (r.run.id)}
		<div class="words" style:top="{r.base + 8}px" data-enter style="--enter-i: {i}">
			<div>
				<b>{r.run.name}</b>
				<p>{dayOf(r.run.start)}, {km(r.run.distance)}, {metres(r.run.climb)} up</p>
			</div>
			<strong>{finish(r.run)}</strong>
		</div>
	{/each}
</div>

<style>
	.ridges {
		position: relative;
		width: 1080px;
	}
	svg {
		position: absolute;
		inset: 0;
	}
	.line {
		fill: none;
		stroke: #ffd9c4;
		stroke-width: 5;
		stroke-linejoin: round;
	}
	.words {
		position: absolute;
		left: 72px;
		right: 72px;
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 32px;
		text-shadow:
			0 0 22px rgb(0 0 0 / 0.55),
			0 1px 4px rgb(0 0 0 / 0.5);
	}
	.words div {
		min-width: 0;
	}
	b {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 38px;
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.015em;
	}
	p {
		font-size: 27px;
		font-weight: 500;
		line-height: 1.3;
		color: rgb(255 255 255 / 0.88);
	}
	strong {
		font-size: 46px;
		font-weight: 600;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
</style>
