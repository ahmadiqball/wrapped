<!--
	What's behind the words: a photo or map picture filling the card, darkened where text goes.
	Without a map picture (no connection, or maps turned off) the routes are drawn as plain
	glowing lines instead.
-->
<script lang="ts">
	import { CARD_H, CARD_W } from '#lib/core/canvas.ts';
	import type { Activity } from '../types';
	import { together } from './draw';

	interface Props {
		src?: string;
		/** Drawn when there's no picture. */
		routes?: Activity[];
		/** Darkness from 0 to 1 at heights in %, e.g. [[0.45, 0], [0, 14]]. */
		shade: [dark: number, at: number][];
		brightness?: number;
	}

	let { src, routes = [], shade, brightness = 1 }: Props = $props();

	const lines = $derived(src ? [] : together(routes, { x: 110, y: 300, w: 860, h: 820 }));
	const faint = $derived(Math.max(0.3, Math.min(1, 6 / Math.max(1, lines.length) + 0.25)));
	const gradient = $derived(shade.map(([a, at]) => `rgb(9 9 12 / ${a}) ${at}%`).join(', '));
</script>

<div class="bleed scene">
	{#if src}
		<img
			class="drift"
			{src}
			alt=""
			style:filter={brightness === 1 ? null : `brightness(${brightness})`}
		/>
	{:else if lines.length}
		<svg class="drift" width={CARD_W} height={CARD_H} viewBox="0 0 {CARD_W} {CARD_H}">
			<g opacity={faint}>
				{#each lines as d, i (i)}
					<path {d} class="wide" /><path {d} class="mid" /><path {d} class="core" />
				{/each}
			</g>
		</svg>
	{/if}
	<div class="shade" style:background="linear-gradient(180deg, {gradient})"></div>
</div>

<style>
	.scene {
		overflow: hidden;
	}
	img,
	svg,
	.shade {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	img {
		object-fit: cover;
	}
	path {
		fill: none;
		stroke: var(--st-orange);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.wide {
		stroke-width: 24px;
		opacity: 0.14;
	}
	.mid {
		stroke-width: 10px;
		opacity: 0.45;
	}
	.core {
		stroke: #ffd2b5;
		stroke-width: 4px;
	}
</style>
