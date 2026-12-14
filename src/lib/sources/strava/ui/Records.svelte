<!-- The year's records as a list, each with its route's shape. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { fit } from './draw';
	import { dayOf } from './format';
	import { recordRows } from './records';

	let { stats }: { stats: StravaStats } = $props();
	const all = $derived(recordRows(stats));
	const shapes = $derived(all.some((r) => r.a.route));
</script>

<ul>
	{#each all as { label, value, a }, i (label)}
		<li data-enter style="--enter-i: {i}" class:plain={!shapes}>
			<svg width="130" height="100" viewBox="0 0 130 100">
				{#if a.route}<path d={fit(a.route, { x: 3, y: 3, w: 124, h: 94 }).d} />{/if}
			</svg>
			<div>
				<b>{label}</b>
				<p>{a.name}, {dayOf(a.start, true)}</p>
			</div>
			<strong>{value}</strong>
		</li>
	{/each}
</ul>

<style>
	li {
		display: grid;
		grid-template-columns: 130px 1fr auto;
		gap: 46px;
		align-items: center;
		height: 172px;
	}
	.plain {
		grid-template-columns: 1fr auto;
	}
	.plain svg {
		display: none;
	}
	li + li {
		border-top: 2px solid rgb(255 255 255 / 0.12);
	}
	li div {
		min-width: 0;
	}
	path {
		fill: none;
		stroke: var(--st-orange);
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	b {
		font-size: 32px;
		font-weight: 500;
	}
	p {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 25px;
		color: var(--card-muted);
	}
	strong {
		font-size: 46px;
		font-weight: 600;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}
</style>
