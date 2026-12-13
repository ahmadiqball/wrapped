<!--
	Full-bleed card backdrop from a Look: base colour, blurred cover, colour blobs, shade.
	In the viewer (CardFrame's `animate`) the cover slowly breathes and the blobs drift and
	pulse; exported PNGs catch everything at rest. Respects reduced motion.
-->
<script lang="ts">
	import type { Look } from './look';

	let { look }: { look: Look } = $props();
</script>

<div class="bleed backdrop" style:background={look.deep} aria-hidden="true">
	{#if look.blur}
		<div class="img" style:background-image={`url("${look.blur}")`}></div>
	{/if}
	{#each look.blobs as colour, i (i)}
		<span
			class="blob b{i}"
			style:background={`radial-gradient(closest-side, ${colour}, transparent)`}
		></span>
	{/each}
	<div class="shade" style:background={look.shade}></div>
</div>

<style>
	.backdrop {
		overflow: hidden;
	}

	.img,
	.shade {
		position: absolute;
		inset: 0;
	}

	.img {
		background-position: center;
		background-size: cover;
	}

	.blob {
		position: absolute;
		width: 1300px;
		height: 1300px;
		border-radius: 50%;
	}

	.b0 {
		left: -520px;
		top: -380px;
	}

	.b1 {
		right: -560px;
		top: 380px;
	}

	.b2 {
		left: -600px;
		top: 900px;
	}

	.b3 {
		right: -520px;
		bottom: -560px;
	}

	:global(.animate) .img {
		animation: breathe 6s ease-in-out infinite alternate;
	}

	:global(.animate) .blob {
		animation: pulse 4s ease-in-out infinite alternate;
	}

	:global(.animate) .b1 {
		animation-name: pulse-b;
		animation-duration: 5s;
		animation-delay: -1.5s;
	}

	:global(.animate) .b2 {
		animation-duration: 5.5s;
		animation-delay: -3s;
	}

	:global(.animate) .b3 {
		animation-name: pulse-b;
		animation-duration: 4.5s;
		animation-delay: -0.8s;
	}

	/* The cover breathes in and out, drifting a little. */
	@keyframes breathe {
		to {
			transform: scale(1.25) translate(-4%, 3%);
			filter: brightness(1.25);
		}
	}

	/* Colour lights swell, brighten and wander; two directions so they don't move in step. */
	@keyframes pulse {
		from {
			transform: translate(-60px, -40px) scale(0.85);
			opacity: 0.5;
		}
		to {
			transform: translate(180px, 140px) scale(1.5);
			opacity: 1;
		}
	}

	@keyframes pulse-b {
		from {
			transform: translate(80px, 60px) scale(0.9);
			opacity: 0.55;
		}
		to {
			transform: translate(-200px, -120px) scale(1.45);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.animate) .img,
		:global(.animate) .blob {
			animation: none;
		}
	}
</style>
