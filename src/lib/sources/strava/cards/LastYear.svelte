<!-- Distance adding up through the year, against the year before. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import Facts from '../ui/Facts.svelte';
	import { km, MONTHS, whole } from '../ui/format';

	let { stats, year }: CardProps<StravaStats> = $props();

	const X = 72;
	const W = 826;
	const TOP = 330;
	const FLOOR = 1110;

	const last = $derived(stats.last!);
	const days = $derived.by(() => {
		const out = Array.from({ length: 366 }, () => 0);
		const from = Date.UTC(year, 0, 1);
		for (const a of stats.activities) {
			out[Math.round((Date.parse(a.start.slice(0, 10)) - from) / 86_400_000)] += a.distance;
		}
		return out;
	});
	const now = $derived(
		addUp(
			days,
			days.findLastIndex((d) => d > 0)
		)
	);
	const then = $derived(addUp(last.days, 364));
	const top = $derived(Math.max(now[now.length - 1], then[then.length - 1]));

	function addUp(list: number[], end: number): number[] {
		let total = 0;
		return list.slice(0, end + 1).map((d) => (total += d));
	}
	const x = (i: number) => X + (i / 364) * W;
	const y = (m: number) => FLOOR - (m / top) * (FLOOR - TOP);
	const line = (c: number[]) =>
		'M' + c.map((m, i) => `${x(i).toFixed(1)} ${y(m).toFixed(1)}`).join('L');

	/** Three or four round guide lines: 200, 400, 600 km and so on. */
	const guides = $derived.by(() => {
		const rough = top / 1000 / 4;
		const size = 10 ** Math.floor(Math.log10(rough));
		const step = [1, 2, 5, 10].map((n) => n * size).find((n) => n >= rough * 0.9)!;
		return Array.from({ length: 6 }, (_, i) => (i + 1) * step).filter((k) => k * 1000 <= top);
	});
	const ratio = $derived(stats.distance / last.distance);
	const title = $derived(
		ratio >= 1.15
			? `${ratio.toFixed(1)} times as far as ${last.year}`
			: ratio >= 0.9
				? `Right up there with ${last.year}`
				: `${km(stats.distance)} this time`
	);
	const id = $props.id();
</script>

<svg class="bleed" viewBox="0 0 1080 1920" width="1080" height="1920">
	<defs>
		<linearGradient id="fill-{id}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#ff6a2b" stop-opacity=".32" />
			<stop offset="1" stop-color="#ff6a2b" stop-opacity="0" />
		</linearGradient>
	</defs>
	{#each guides as k (k)}
		<path class="guide" d="M{X} {y(k * 1000)}H{X + W}" />
		<text class="small" x={X} y={y(k * 1000) - 12}>{whole(k)} km</text>
	{/each}
	<path class="floor" d="M{X} {FLOOR}H{X + W}" />
	{#each [0, 3, 6, 9] as m (m)}
		<text x={x((Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / 86_400_000)} y={FLOOR + 42}>
			{MONTHS[m].slice(0, 3)}
		</text>
	{/each}
	<g data-enter style="--enter-i: 1">
		<path d={line(then)} class="then" />
		<circle cx={x(then.length - 1)} cy={y(then[then.length - 1])} r="9" class="then-dot" />
		<text class="end" x={x(then.length - 1) + 22} y={y(then[then.length - 1]) + 10}>
			{last.year}
		</text>
	</g>
	<g data-enter style="--enter-i: 3">
		<path d="{line(now)}L{x(now.length - 1)} {FLOOR}L{X} {FLOOR}Z" fill="url(#fill-{id})" />
		<path d={line(now)} class="now" />
		<circle cx={x(now.length - 1)} cy={y(now[now.length - 1])} r="11" class="now-dot" />
		<text
			class="end strong"
			x={x(now.length - 1) + 26}
			y={y(now[now.length - 1]) +
				(Math.abs(y(now[now.length - 1]) - y(then[then.length - 1])) < 34 && now.length > 340
					? -26
					: 10)}
		>
			{year}
		</text>
	</g>
</svg>
<Facts
	{title}
	line="{km(last.distance)} then, {km(stats.distance)} now"
	facts={[
		{ label: 'Activities', value: `${whole(last.count)} → ${whole(stats.count)}` },
		...(last.climb >= 100 && stats.climb >= 100
			? [{ label: 'Climbed', value: `${whole(last.climb)} → ${whole(stats.climb)} m` }]
			: [])
	]}
/>

<style>
	path {
		fill: none;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	path[fill] {
		fill: revert-layer;
	}
	.guide {
		stroke: rgb(255 255 255 / 0.11);
		stroke-width: 2;
	}
	.floor {
		stroke: rgb(255 255 255 / 0.25);
		stroke-width: 2;
	}
	.then {
		stroke: #a9afbb;
		stroke-width: 5;
	}
	.now {
		stroke: var(--st-orange);
		stroke-width: 7;
	}
	.then-dot {
		fill: #a9afbb;
	}
	.now-dot {
		fill: var(--st-orange);
	}
	text {
		fill: var(--card-muted);
		font-size: 24px;
		font-weight: 500;
	}
	.small {
		font-size: 22px;
		fill: rgb(255 255 255 / 0.5);
	}
	.end {
		font-size: 30px;
		font-weight: 600;
	}
	.strong {
		fill: #fff;
	}
</style>
