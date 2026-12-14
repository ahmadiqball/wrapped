<!-- Words over one of the three stacked maps, on the left where the route isn't. -->
<script lang="ts">
	import type { Activity } from '../types';
	import { together } from './draw';

	interface Props {
		/** Where the strip starts on the card, in px. */
		top: number;
		index: number;
		label?: string;
		title: string;
		note: string;
		/** Drawn as plain lines when there's no map picture behind. */
		routes: Activity[];
	}

	let { top, index, label, title, note, routes }: Props = $props();
	const lines = $derived(together(routes, { x: 480, y: index ? 70 : 190, w: 520, h: 290 }));
</script>

<div class="strip" style:top="calc({top}px - var(--body-top))">
	{#if lines.length}
		<svg width="1080" height="480" viewBox="0 0 1080 480">
			{#each lines as d, i (i)}<path {d} />{/each}
		</svg>
	{/if}
	<div class="words" style:top="{index ? 198 : 268}px" data-enter style="--enter-i: {index * 2}">
		{#if label}<p>{label}</p>{/if}
		<b class:big={label}>{title}</b>
		<p class="note">{note}</p>
	</div>
</div>

<style>
	.strip {
		position: absolute;
		left: 0;
		width: 100%;
	}
	svg {
		position: absolute;
		top: 0;
		left: calc(var(--safe-x) * -1);
	}
	path {
		fill: none;
		stroke: var(--st-orange);
		stroke-width: 4px;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.words {
		position: absolute;
		left: 0;
		max-width: 420px;
		text-shadow: 0 1px 14px rgb(0 0 0 / 0.7);
	}
	b {
		display: block;
		font-size: 44px;
		font-weight: 600;
		line-height: 1.15;
		letter-spacing: -0.02em;
	}
	.big {
		font-size: 54px;
	}
	p {
		font-size: 26px;
		line-height: 1.25;
		color: rgb(255 255 255 / 0.8);
	}
	.note {
		margin-top: 6px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
