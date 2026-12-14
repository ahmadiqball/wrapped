<!--
	A 24-hour clock with a dot per activity, for inside an svg: 12 am at y 300, 12 pm at y 1100,
	on the 1080-wide card.
-->
<script lang="ts">
	import type { Activity } from '../types';
	import { startMinute, type clockOf } from '../facts';
	import { startOf } from './format';

	interface Props {
		clock: NonNullable<ReturnType<typeof clockOf>>;
		/** On your own photo: darker inside and brighter lines, so it reads on anything. */
		overlay?: boolean;
	}

	let { clock: c, overlay = false }: Props = $props();

	const CX = 540;
	const CY = 700;
	const R = 400;

	const furthest = $derived(Math.max(...c.list.map((a) => a.distance)) / 1000);
	// A square-root scale, so short ones don't pile up in the middle.
	const out = (km: number) => 40 + Math.sqrt(km / furthest) * (R - 40);
	const spot = (r: number, hour: number): [number, number] => {
		const turn = (hour / 24) * 2 * Math.PI;
		return [CX + r * Math.sin(turn), CY - r * Math.cos(turn)];
	};
	const at = (a: Activity) => spot(out(a.distance / 1000), startMinute(a) / 60);
	/** Four rings that double: 5, 10, 20, 40 for a 60 km year. */
	const rings = $derived.by(() => {
		const size = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50].findLast((n) => n * 8 <= furthest) ?? 0.25;
		return [1, 2, 4, 8].map((n) => n * size);
	});
	/** A label goes to whichever side of its dot has room. */
	const marks = $derived(
		(
			[
				['Earliest', c.earliest],
				['Latest', c.latest]
			] as const
		).map(([name, a]) => {
			const [x, y] = at(a);
			const left = x > CX;
			return { name, x, y, dx: left ? -34 : 36, anchor: left ? 'end' : 'start', time: startOf(a) };
		})
	);
</script>

<g class:overlay>
	{#if overlay}<circle class="shade" cx={CX} cy={CY} r={R + 34} />{/if}
	{#each rings as k, i (k)}
		{@const [x, y] = spot(out(k), 3.4)}
		<circle class="ring" cx={CX} cy={CY} r={out(k)} />
		<text class="small" x={x + 4} y={y - 4}>{k}{i === 3 ? ' km' : ''}</text>
	{/each}
	<path class="ring" d="M{CX} {CY - R}V{CY + R}" />
	{#each Array.from({ length: 24 }, (_, i) => i) as h (h)}
		{@const [x1, y1] = spot(R + 8, h)}
		{@const [x2, y2] = spot(R + (h % 6 ? 16 : 24), h)}
		<line {x1} {y1} {x2} {y2} class:quarter={h % 6 === 0} />
	{/each}
	<text x={CX} y={CY - R - 40} text-anchor="middle">12 am</text>
	<text x="1008" y={CY + 46} text-anchor="end">6 am</text>
	<text x={CX} y={CY + R + 60} text-anchor="middle">12 pm</text>
	<text x="72" y={CY + 46}>6 pm</text>
	{#each c.list as a, i (a.id || i)}
		{@const [cx, cy] = at(a)}
		<circle
			class="dot"
			class:pm={startMinute(a) >= 720}
			{cx}
			{cy}
			r="10"
			data-enter
			style="--enter-i: {(startMinute(a) / 1440) * 10}"
		/>
	{/each}
	{#each marks as m (m.name)}
		<g data-enter style="--enter-i: 11">
			<circle class="pick" cx={m.x} cy={m.y} r="21" />
			<text class="who" x={m.x + m.dx} y={m.y - 4} text-anchor={m.anchor}>{m.name}</text>
			<text class="when" x={m.x + m.dx} y={m.y + 26} text-anchor={m.anchor}>{m.time}</text>
		</g>
	{/each}
</g>

<style>
	.overlay {
		--ring: 0.42;
		--small: 0.85;
	}
	.overlay text {
		paint-order: stroke;
		stroke: rgb(0 0 0 / 0.5);
		stroke-width: 5px;
		stroke-linejoin: round;
	}
	.shade {
		fill: rgb(9 9 12 / 0.42);
	}
	.ring {
		fill: none;
		stroke: rgb(255 255 255 / var(--ring, 0.15));
		stroke-width: 2;
	}
	line {
		stroke: rgb(255 255 255 / 0.25);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.quarter {
		stroke: rgb(255 255 255 / 0.56);
	}
	.dot {
		fill: var(--st-white);
		fill-opacity: 0.92;
		stroke: var(--card-bg);
		stroke-width: 2.5;
	}
	.pm {
		fill: var(--st-orange);
	}
	.pick {
		fill: none;
		stroke: #fff;
		stroke-width: 3;
	}
	text {
		fill: var(--card-muted);
		font-size: 26px;
		font-weight: 500;
	}
	.small {
		font-size: 21px;
		fill: rgb(255 255 255 / var(--small, 0.55));
	}
	/* A dark outline keeps the labels readable over dots and rings. */
	.who,
	.when {
		paint-order: stroke;
		stroke: rgb(11 11 13 / 0.85);
		stroke-width: 6px;
		stroke-linejoin: round;
	}
	.who {
		font-weight: 600;
		fill: #fff;
	}
	.when {
		font-size: 25px;
	}
</style>
