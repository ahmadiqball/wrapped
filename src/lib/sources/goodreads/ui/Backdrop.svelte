<!--
	Full-bleed card backdrop from a Look: base colour, blurred cover, colour blobs, shade.
	In the viewer and in videos (CardFrame's `animate`) the cover slowly breathes, the blobs
	travel across the card, and three extra lights in the same colours float over the shade.
	Saved images catch the blobs at rest, without the lights. Respects reduced motion.
-->
<script lang="ts">
	import type { Look } from './look';

	let { look }: { look: Look } = $props();

	/** Three lights whatever the card has; a one-book card adds its light accent for contrast. */
	const lights = $derived.by(() => {
		const colours = look.blur
			? [look.blobs[0], `color-mix(in srgb, ${look.accent} 45%, transparent)`]
			: look.blobs;
		return colours.length ? [0, 1, 2].map((i) => colours[(i + 1) % colours.length]) : [];
	});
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
	{#each lights as colour, i (i)}
		<span
			class="light l{i}"
			style:background={`radial-gradient(closest-side, ${colour}, transparent)`}
		></span>
	{/each}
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

	/* Not in saved images: only the animations below make these visible. */
	.light {
		position: absolute;
		width: 900px;
		height: 900px;
		border-radius: 50%;
		opacity: 0;
	}

	.l0 {
		left: -350px;
		top: 60px;
	}

	.l1 {
		right: -380px;
		top: 560px;
	}

	.l2 {
		left: -120px;
		top: 1180px;
	}

	/* Each on its own path and clock, so the colours keep meeting in new places. */
	:global(.animate) .blob {
		animation: roam-a 8s ease-in-out infinite;
	}

	:global(.animate) .b1 {
		animation: roam-b 9s ease-in-out -3s infinite;
	}

	:global(.animate) .b2 {
		animation: roam-c 8.5s ease-in-out -5s infinite;
	}

	:global(.animate) .b3 {
		animation: roam-b 7.5s ease-in-out -1.5s infinite reverse;
	}

	:global(.animate) .l0 {
		animation: float-a 6.5s ease-in-out infinite;
	}

	:global(.animate) .l1 {
		animation: float-b 8s ease-in-out -2s infinite;
	}

	:global(.animate) .l2 {
		animation: float-c 7s ease-in-out -4s infinite;
	}

	/* The cover breathes in and out, drifting a little. */
	@keyframes breathe {
		to {
			transform: scale(1.25) translate(-4%, 3%);
			filter: brightness(1.25);
		}
	}

	/* Wide loops under the shade, swelling on the way. */
	@keyframes roam-a {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
			opacity: 0.8;
		}
		30% {
			transform: translate(520px, 260px) scale(1.35);
			opacity: 1;
		}
		65% {
			transform: translate(180px, 760px) scale(1.1);
			opacity: 0.7;
		}
	}

	@keyframes roam-b {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
			opacity: 0.8;
		}
		35% {
			transform: translate(-560px, -320px) scale(1.4);
			opacity: 1;
		}
		70% {
			transform: translate(-220px, 300px) scale(1.05);
			opacity: 0.7;
		}
	}

	@keyframes roam-c {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
			opacity: 0.8;
		}
		40% {
			transform: translate(620px, -380px) scale(1.3);
			opacity: 1;
		}
		75% {
			transform: translate(300px, 120px) scale(1.15);
			opacity: 0.75;
		}
	}

	/* Over the shade, so brighter; kept faint enough for white type to read. */
	@keyframes float-a {
		0%,
		100% {
			transform: translate(0, 0) scale(0.8);
			opacity: 0.15;
		}
		40% {
			transform: translate(560px, 240px) scale(1.2);
			opacity: 0.8;
		}
		75% {
			transform: translate(260px, 620px) scale(1);
			opacity: 0.5;
		}
	}

	@keyframes float-b {
		0%,
		100% {
			transform: translate(0, 0) scale(0.9);
			opacity: 0.2;
		}
		35% {
			transform: translate(-480px, 380px) scale(1.25);
			opacity: 0.7;
		}
		70% {
			transform: translate(-620px, -260px) scale(0.95);
			opacity: 0.5;
		}
	}

	@keyframes float-c {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
			opacity: 0.25;
		}
		45% {
			transform: translate(420px, -560px) scale(1.2);
			opacity: 0.8;
		}
		80% {
			transform: translate(-120px, -240px) scale(0.85);
			opacity: 0.2;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.animate) .img,
		:global(.animate) .blob,
		:global(.animate) .light {
			animation: none;
		}
	}
</style>
