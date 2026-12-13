<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { BookRef, GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import { fitFont, fmt } from '../ui/layout';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats }: CardProps<GoodreadsStats> = $props();

	const p = $derived(stats.pages);
	const total = $derived(fmt(p.total));
	const ends = $derived(
		[
			['longest', p.longest],
			['shortest', p.shortest]
		].filter((e): e is [string, BookRef] => e[1] !== null)
	);
	const l = $derived(look(stats, p.longest ? [p.longest] : []));

	// Every book with a page count, as a whole cover in one overlapping row, in reading order.
	const ROW_W = 936;
	const COVER_W = 150;
	const shelf = $derived(stats.books.filter((b) => b.pages));
	// How far each cover sits from the one before: spread over the row, never apart.
	const step = $derived(
		shelf.length > 1 ? Math.min(COVER_W + 14, (ROW_W - COVER_W) / (shelf.length - 1)) : 0
	);
	const rowW = $derived(COVER_W + step * Math.max(0, shelf.length - 1));
	// A page a minute is a rough adult reading pace; the label says so.
	const hours = $derived(Math.round(p.total / 60));
	const timesLongest = $derived(p.longest?.pages ? Math.floor(p.total / p.longest.pages) : 0);
	const perBook = $derived(p.counted ? Math.round(p.total / p.counted) : 0);
</script>

<div class="pages" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Pages turned</p>

	<h2 class="headline" data-enter style="--enter-i: 1">
		<span class="n" style:font-size="{fitFont(total, 936, 210, 0.56)}px">{total}</span>
		<em>pages.</em>
	</h2>

	<div class="strip" data-enter style="--enter-i: 2">
		<div class="row" style:width="{rowW}px" style:height="{COVER_W * 1.5}px">
			{#each shelf as book, i (book.title)}
				<span class="slot" style:left="{i * step}px">
					<Cover {book} covers={stats.covers} width={COVER_W} />
				</span>
			{/each}
		</div>
		<p class="note">Every book of the year. About {p.perDay} pages a day.</p>
	</div>

	<div class="facts" data-enter style="--enter-i: 3">
		<div><b>{fmt(hours)}</b><span>hours, at a page a minute</span></div>
		{#if timesLongest > 1 && p.longest}
			<div><b>{timesLongest}×</b><span class="clamp-2">{p.longest.shortTitle} over</span></div>
		{/if}
		<div><b>{fmt(perBook)}</b><span>pages per book</span></div>
	</div>

	<div class="ends" data-enter style="--enter-i: 4">
		{#each ends as [label, book], i (label)}
			<div class="end">
				<Cover {book} covers={stats.covers} width={140} tilt={i ? 3 : -3} />
				<div>
					<p class="k">{label}</p>
					<p class="title clamp-2">{book.shortTitle}</p>
					<p class="v">{fmt(book.pages ?? 0)} pages</p>
				</div>
			</div>
		{/each}
	</div>
</div>

<style>
	.pages {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 40px;
	}

	.headline {
		display: flex;
		flex-direction: column;
	}

	.n {
		line-height: 0.85;
		letter-spacing: -0.04em;
	}

	.headline em {
		margin-top: 8px;
		font-size: 92px;
	}

	.row {
		position: relative;
		max-width: 100%;
	}

	.slot {
		position: absolute;
		top: 0;
	}

	.note {
		margin-top: 18px;
		font: 700 28px/1.2 var(--font-ui);
		color: var(--card-muted);
	}

	.facts {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		gap: 30px;
		padding-top: 32px;
		border-top: 2px solid var(--line);
	}

	.facts div {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.facts b {
		font: 900 76px/1 var(--font-ui);
		letter-spacing: -0.03em;
		color: var(--accent);
	}

	.facts span {
		font: 700 26px/1.25 var(--font-ui);
		color: var(--soft);
	}

	.ends {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 30px;
		padding-top: 32px;
		border-top: 2px solid var(--line);
	}

	.end {
		display: flex;
		align-items: center;
		gap: 26px;
	}

	.end > div {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}

	.k {
		font: 900 22px/1 var(--font-ui);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		color: var(--card-muted);
	}

	.title {
		font: 900 32px/1.15 var(--font-ui);
	}

	.v {
		font: 700 26px/1 var(--font-ui);
		color: var(--accent);
	}
</style>
