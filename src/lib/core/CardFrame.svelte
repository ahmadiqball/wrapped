<!--
	The card itself: always exactly 1080 × 1920 CSS px, never viewport-dependent.
	This is the node that gets captured for export. Scale it for preview with <ScaledCard>.

	Every card carries the source mark and year and the site credit, inside Instagram's safe
	area, so a card makes sense when posted on its own. By default the mark and year get a
	band at the top; with `theme.band: 'bottom'` they sit above the site address in two small lines,
	and with 'line' they share one line with it.

	Full-bleed backdrops: give an element inside a card the class `bleed` and it covers the
	whole 1080 × 1920 card behind the content.

	Entrance animations: mark elements in a card with `data-enter` (and optionally
	`style="--enter-i: 2"` to stagger). They only run when `animate` is true, which the
	viewer sets and the exporter never does, so PNGs are always static.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SourceTheme } from './types';
	import { CARD_H, CARD_W, SAFE_BOTTOM, SAFE_TOP, SAFE_X, SITE_CREDIT } from './canvas';

	interface Props {
		theme: SourceTheme;
		year: number;
		animate?: boolean;
		/** The rendered root element, for export. */
		node?: HTMLElement;
		children: Snippet;
	}

	let { theme, year, animate = false, node = $bindable(), children }: Props = $props();
	const Mark = $derived(theme.mark);
	const top = $derived((theme.band ?? 'top') === 'top');
	const inline = $derived(theme.band === 'line');
</script>

<div
	bind:this={node}
	class="card {theme.className}"
	class:animate
	style:--card-w="{CARD_W}px"
	style:--card-h="{CARD_H}px"
	style:--safe-top="{SAFE_TOP}px"
	style:--safe-bottom="{SAFE_BOTTOM}px"
	style:--safe-x="{SAFE_X}px"
	class:band-bottom={!top}
	class:band-line={inline}
>
	{#if top}
		<header class="band top">
			<span class="mark"><Mark /></span>
			<span class="year">{year}</span>
		</header>
	{/if}

	<main class="body">
		{@render children()}
	</main>

	<footer class="band bottom">
		{#if !top}
			<span class="line">
				{#if inline}<Mark />&nbsp;<span class="year">{year}</span>
				{:else}<span class="year">{year}</span>&nbsp;<Mark />{/if}
			</span>
		{/if}
		<span class="line site">{SITE_CREDIT}</span>
	</footer>
</div>

<style>
	/* Defaults at zero specificity, so a source's theme.css (one plain class) always wins. */
	:where(.card) {
		--card-bg: #15151a;
		--card-fg: #f4f1ea;
		--card-muted: color-mix(in oklab, var(--card-fg) 55%, var(--card-bg));
		--card-accent: #ff5a36;
		--font-display: 'Space Grotesk Variable', system-ui, sans-serif;
		--font-data: 'Space Grotesk Variable', ui-monospace, monospace;
		--band-h: 96px;
		--body-top: calc(var(--safe-top) + var(--band-h) + 24px);
		--body-bottom: calc(var(--safe-bottom) + var(--band-h) + 24px);

		background: var(--card-bg);
		color: var(--card-fg);
		font-family: var(--font-display);
	}

	.card {
		position: relative;
		box-sizing: border-box;
		width: var(--card-w);
		height: var(--card-h);
		overflow: hidden;
		/* A card inside a <button> (the deck grid) must not inherit its centred text. */
		text-align: start;
		/* Lets a card paint a full-bleed backdrop at z-index -1 above the frame background. */
		isolation: isolate;
		/* Keep text crisp and identical between preview and export. */
		-webkit-font-smoothing: antialiased;
		text-rendering: geometricPrecision;
	}

	.band {
		position: absolute;
		left: var(--safe-x);
		right: var(--safe-x);
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: var(--band-h);
		font-family: var(--font-data);
		color: var(--card-muted);
	}

	.top {
		top: var(--safe-top);
		font-size: 36px;
		letter-spacing: 0.04em;
	}

	.mark {
		display: flex;
		align-items: center;
		height: 100%;
		color: var(--card-fg);
	}

	.year {
		font-variant-numeric: tabular-nums;
	}

	.bottom {
		bottom: var(--safe-bottom);
		justify-content: center;
		font-size: 28px;
		letter-spacing: 0.12em;
		text-transform: lowercase;
	}

	.band-bottom {
		--body-top: calc(var(--safe-top) + 24px);
	}

	/* With the mark in the bottom band, it sits above the site address on its own line. */
	.band-bottom .bottom {
		flex-direction: column;
		justify-content: center;
		gap: 10px;
	}
	.band-line .bottom {
		flex-direction: row;
		align-items: flex-start;
		justify-content: space-between;
		padding-top: 28px;
		box-sizing: border-box;
		font-size: 25px;
		letter-spacing: 0;
		text-transform: none;
	}
	.band-line .site {
		letter-spacing: 0;
	}
	.line {
		display: inline-flex;
		align-items: center;
	}
	.site {
		text-transform: none;
		letter-spacing: 0.08em;
	}

	.body {
		position: absolute;
		top: var(--body-top);
		bottom: var(--body-bottom);
		left: var(--safe-x);
		right: var(--safe-x);
		display: flex;
		flex-direction: column;
	}

	.body :global(.bleed) {
		position: absolute;
		top: calc(var(--body-top) * -1);
		bottom: calc(var(--body-bottom) * -1);
		left: calc(var(--safe-x) * -1);
		right: calc(var(--safe-x) * -1);
		z-index: -1;
	}

	.animate :global([data-enter]) {
		animation: card-enter 700ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
		animation-delay: calc(var(--enter-i, 0) * 110ms + 80ms);
	}

	@keyframes card-enter {
		from {
			opacity: 0;
			transform: translateY(40px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.animate :global([data-enter]) {
			animation: none;
		}
	}
</style>
