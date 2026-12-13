<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { BookRef, GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import { fitFont, fmt } from '../ui/layout';
	import { colourOf, look } from '../ui/look';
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

	// Every book with a page count, as a slice of its cover sized by its pages, in reading order.
	const blocks = $derived(stats.books.filter((b) => b.pages));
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
		<div class="blocks">
			{#each blocks as book (book.title)}
				{@const src = book.isbn13 ? stats.covers[book.isbn13] : undefined}
				<span
					style:flex-grow={book.pages}
					style:background-color={colourOf(stats, book)}
					style:background-image={src ? `url("${src}")` : undefined}
				></span>
			{/each}
		</div>
		<p class="note">Every book, as wide as it was long. About {p.perDay} a day.</p>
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

	.blocks {
		display: flex;
		gap: 3px;
		height: 170px;
		border-radius: 20px;
		overflow: hidden;
	}

	.blocks span {
		flex-basis: 0;
		min-width: 4px;
		background-position: center;
		background-size: cover;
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
