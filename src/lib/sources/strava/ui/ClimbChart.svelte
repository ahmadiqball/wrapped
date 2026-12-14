<!-- The year's climbing added up, for inside an svg: x 72 to 1008, y 330 to 1190 of the card. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { heightFor } from '../facts';
	import { metres, MONTHS } from './format';

	/** `overlay`: on your own photo, so stronger lines and outlined words. */
	let { stats, overlay = false }: { stats: StravaStats; overlay?: boolean } = $props();

	const X = 72;
	const W = 936;
	const TOP = 330;
	const FLOOR = 1150;
	const id = $props.id();

	const year = $derived(stats.year);
	const peak = $derived(heightFor(stats.climb)!);
	const times = $derived(stats.climb / peak.height);
	const day = (iso: string) => (Date.parse(iso.slice(0, 10)) - Date.UTC(year, 0, 1)) / 86_400_000;
	const x = (d: number) => X + (d / 364) * W;
	const y = (m: number) => FLOOR - (m / stats.climb) * (FLOOR - TOP);
	const steps = $derived.by(() => {
		let total = 0;
		return stats.activities
			.map((a) => {
				const at = x(day(a.start)).toFixed(1);
				const before = y(total).toFixed(1);
				total += a.climb;
				return `${at} ${before}L${at} ${y(total).toFixed(1)}`;
			})
			.join('L');
	});
	const end = $derived(x(day(stats.activities[stats.activities.length - 1].start)));
	/** Dashed lines at whole Everests, thinned out when there are many. */
	const marks = $derived.by(() => {
		const step = Math.max(1, Math.ceil(times / 5));
		return Array.from({ length: Math.floor(times / step) }, (_, i) => (i + 1) * step);
	});
</script>

<g class:overlay>
	<defs>
		<linearGradient id="fill-{id}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#ff6a2b" stop-opacity=".5" />
			<stop offset="1" stop-color="#ff6a2b" stop-opacity=".04" />
		</linearGradient>
	</defs>
	<path d="M{X} {FLOOR}L{steps}L{end} {FLOOR}Z" fill="url(#fill-{id})" />
	{#each marks as n (n)}
		<path class="mark" d="M{X} {y(n * peak.height)}H{X + W}" />
		<text class="name" x={X} y={y(n * peak.height) - 14}>
			{n === 1 ? `1 ${peak.name}, ${metres(peak.height)}` : `${n} ${peak.many}`}
		</text>
	{/each}
	<path class="line" d="M{X} {FLOOR}L{steps}" />
	<circle cx={end} cy={TOP} r="10" />
	{#each [0, 3, 6, 9] as m (m)}
		<text x={x((Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / 86_400_000)} y={FLOOR + 40}>
			{MONTHS[m].slice(0, 3)}
		</text>
	{/each}
</g>

<style>
	.overlay text {
		fill: #fff;
		paint-order: stroke;
		stroke: rgb(0 0 0 / 0.45);
		stroke-width: 5px;
		stroke-linejoin: round;
	}
	.overlay .mark {
		stroke: rgb(255 255 255 / 0.8);
	}
	.line {
		fill: none;
		stroke: var(--st-orange);
		stroke-width: 6;
		stroke-linejoin: round;
	}
	.mark {
		stroke: rgb(255 255 255 / 0.4);
		stroke-width: 2;
		stroke-dasharray: 2 12;
		stroke-linecap: round;
	}
	circle {
		fill: var(--st-orange);
	}
	text {
		fill: var(--card-muted);
		font-size: 24px;
		font-weight: 500;
	}
	.name {
		font-size: 25px;
		fill: rgb(255 255 255 / 0.82);
	}
</style>
