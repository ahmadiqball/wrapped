<!--
	Preview wrapper: lays out a box of the scaled size and shrinks the fixed 1080 × 1920
	card into it with a transform. The card itself is untouched, so it can still be
	captured at scale 1. The dev safe-zone overlay lives here, outside the captured node.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { CARD_H, CARD_W, SAFE_BOTTOM, SAFE_TOP } from './canvas';
	import { devTools } from './dev.svelte';

	interface Props {
		scale: number;
		children: Snippet;
	}

	let { scale, children }: Props = $props();
</script>

<div class="box" style:width="{CARD_W * scale}px" style:height="{CARD_H * scale}px">
	<div class="scaler" style:transform="scale({scale})">
		{@render children()}

		{#if devTools.enabled && devTools.safeZones}
			<div class="zone top" style:height="{SAFE_TOP}px">profile row · {SAFE_TOP}px</div>
			<div class="zone bottom" style:height="{SAFE_BOTTOM}px">reply bar · {SAFE_BOTTOM}px</div>
		{/if}
	</div>
</div>

<style>
	.box {
		position: relative;
		overflow: hidden;
	}

	.scaler {
		position: absolute;
		top: 0;
		left: 0;
		width: 1080px;
		height: 1920px;
		transform-origin: 0 0;
	}

	.zone {
		position: absolute;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: repeating-linear-gradient(
			-45deg,
			rgb(255 0 80 / 0.35) 0 24px,
			rgb(255 0 80 / 0.2) 24px 48px
		);
		color: white;
		font:
			600 32px/1 system-ui,
			sans-serif;
		pointer-events: none;
	}

	.zone.top {
		top: 0;
		border-bottom: 3px dashed rgb(255 0 80);
	}

	.zone.bottom {
		bottom: 0;
		border-top: 3px dashed rgb(255 0 80);
	}
</style>
