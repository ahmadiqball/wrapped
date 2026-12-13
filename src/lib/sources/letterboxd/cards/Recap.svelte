<!-- The year on one card, Wrapped-style: film of the year as a poster hero, top films and top genres as lists, the numbers along the bottom. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Poster from '../ui/Poster.svelte';
	import { fmt } from '../ui/derive';
	import { recap } from '../ui/recap';

	let { stats, year }: CardProps<LetterboxdStats> = $props();
	const r = $derived(recap(stats));
</script>

<div class="bleed" style="--hero-h: 820px">
	<div class="hero"><Poster {stats} film={r.best} class="img moves" position="center 20%" /></div>
</div>

<div class="a">
	<p class="label" data-enter>Your {year} in film</p>
	<div class="lists" data-enter style="--enter-i: 1">
		<div>
			<p class="k">Top films</p>
			<ol>
				{#each r.top as f, i (f.key)}<li><span>{i + 1}</span><em>{f.name}</em></li>{/each}
			</ol>
		</div>
		<div>
			<p class="k">Top genres</p>
			<ol>
				{#each r.genres as g, i (g)}<li><span>{i + 1}</span><em>{g}</em></li>{/each}
			</ol>
			{#if r.director}
				<p class="k gap">Top director</p>
				<p class="v">{r.director.name}</p>
			{/if}
		</div>
	</div>
	<div class="nums" data-enter style="--enter-i: 2">
		<div>
			<p class="k">Films</p>
			<b class="o">{fmt(r.films)}</b>
		</div>
		{#if r.hours !== null}<div>
				<p class="k">Hours</p>
				<b class="g">{fmt(r.hours)}</b>
			</div>{/if}
		<div>
			<p class="k">Type</p>
			<b class="t">{r.type.replace('The ', '')}</b>
		</div>
	</div>
</div>

<style>
	.hero :global(.img) {
		position: absolute;
		inset: 0;
	}
	:global(.animate) .hero :global(.img) {
		animation: lb-breathe 6s ease-in-out infinite alternate;
	}
	.a {
		flex: 1;
		align-self: stretch;
		text-align: left;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 40px;
		padding-bottom: 36px;
	}
	.lists {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		gap: 40px;
	}
	.k {
		font: 800 24px/1 var(--font-display);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--card-muted);
		margin-bottom: 16px;
	}
	.k.gap {
		margin-top: 30px;
	}
	ol {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	li {
		display: flex;
		gap: 16px;
		font: 700 38px/1.15 var(--font-display);
	}
	li em {
		min-width: 0;
		overflow: hidden;
		font-style: normal;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	li span {
		color: var(--lb-green);
		min-width: 26px;
	}
	.v {
		font: 700 38px/1.15 var(--font-display);
	}
	.nums {
		display: grid;
		grid-template-columns: auto auto 1fr;
		gap: 50px;
		padding-top: 30px;
		border-top: 2px solid rgb(255 255 255 / 0.16);
	}
	.nums b {
		font: 800 76px/1 var(--font-display);
		letter-spacing: -0.03em;
	}
	.nums b.t {
		font-size: 52px;
		line-height: 76px;
		color: var(--lb-blue);
	}
	.o {
		color: var(--lb-orange);
	}
	.g {
		color: var(--lb-green);
	}
</style>
