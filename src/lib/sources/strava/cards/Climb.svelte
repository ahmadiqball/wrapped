<!-- Climbing added up through the year as a mountain, against Everest (or something smaller). -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { heightFor } from '../facts';
	import Facts from '../ui/Facts.svelte';
	import { metres, MONTHS } from '../ui/format';
	import { photos } from '../ui/look';
	import Scene from '../ui/Scene.svelte';

	let { stats, year }: CardProps<StravaStats> = $props();

	const X = 72;
	const W = 936;
	const TOP = 330;
	const FLOOR = 1150;
	const id = $props.id();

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
<svg class="bleed" viewBox="0 0 1080 1920" width="1080" height="1920">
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
</svg>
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

<style>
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
