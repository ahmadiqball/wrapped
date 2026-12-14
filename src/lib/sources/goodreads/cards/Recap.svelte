<!-- The year on one card, Wrapped-style: book of the year up top, top books and your author as lists, the numbers along the bottom. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Cover from '../ui/Cover.svelte';
	import Stars from '../ui/Stars.svelte';
	import { fitFont, fmt } from '../ui/layout';
	import { look } from '../ui/look';
	import { recap } from '../ui/recap';

	let { stats, year }: CardProps<GoodreadsStats> = $props();
	const r = $derived(recap(stats));
	const l = $derived(look(stats, r.best ? [r.best] : []));
	const word = $derived(r.type.replace(/^The /, ''));
</script>

<div class="recap" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Your {year} in books</p>

	{#if r.best}
		<div class="best" data-enter style="--enter-i: 1">
			<Cover book={r.best} covers={stats.covers} width={260} tilt={-4} />
			<div class="what">
				<p class="k">{stats.top[0] ? 'Book of the year' : 'First book'}</p>
				<p
					class="title clamp-2"
					style:font-size="{Math.max(44, fitFont(r.best.shortTitle, 1150, 62, 0.56))}px"
				>
					{r.best.shortTitle}
				</p>
				<p class="by clamp-1">{r.best.author}</p>
				{#if r.best.myRating}<Stars value={r.best.myRating} size={44} color="var(--accent)" />{/if}
			</div>
		</div>
	{/if}

	<div class="lists" data-enter style="--enter-i: 2">
		{#if r.top.length > 1}
			<div>
				<p class="k">Top books</p>
				<ol>
					{#each r.top as b, i (b.title)}<li><span>{i + 1}</span><em>{b.shortTitle}</em></li>{/each}
				</ol>
			</div>
		{/if}
		<div>
			{#if r.author}
				<p class="k">Top author</p>
				<p class="v clamp-2">{r.author.name}</p>
			{/if}
			{#if r.month}
				<p class="k gap">Busiest month</p>
				<p class="v">{r.month}</p>
			{/if}
		</div>
	</div>

	<div class="nums" data-enter style="--enter-i: 3">
		<div>
			<p class="k">Books</p>
			<b>{fmt(r.books)}</b>
		</div>
		{#if r.pages}<div>
				<p class="k">Pages</p>
				<b>{fmt(r.pages)}</b>
			</div>{/if}
		<div>
			<p class="k">Type</p>
			<b class="t" style:font-size="{fitFont(word, 320, 56, 0.6)}px">{word}</b>
		</div>
	</div>
</div>

<style>
	.recap {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 44px;
	}
	.best {
		display: flex;
		align-items: center;
		gap: 44px;
	}
	.what {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.title {
		/* Tall enough for the tails of g and y, which the two-line limit would cut off. */
		font: 900 62px/1.2 var(--font-display);
	}
	.by {
		font: 700 32px/1.2 var(--font-ui);
		color: var(--soft);
	}
	.k {
		margin-bottom: 14px;
		font: 900 22px/1 var(--font-ui);
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--card-muted);
	}
	.what .k {
		margin: 0;
	}
	.k.gap {
		margin-top: 30px;
	}
	.lists {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
		gap: 40px;
		padding-top: 36px;
		border-top: 2px solid var(--line);
	}
	ol {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	li {
		display: flex;
		gap: 16px;
		font: 700 34px/1.2 var(--font-ui);
	}
	li em {
		min-width: 0;
		overflow: hidden;
		font-style: normal;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	li span {
		min-width: 24px;
		color: var(--accent);
	}
	.v {
		font: 900 40px/1.15 var(--font-display);
	}
	.nums {
		display: grid;
		grid-template-columns: auto auto 1fr;
		gap: 50px;
		padding-top: 30px;
		border-top: 2px solid var(--line);
	}
	.nums b {
		display: block;
		font: 900 72px/1 var(--font-ui);
		letter-spacing: -0.02em;
		color: var(--accent);
	}
	.nums b.t {
		line-height: 72px;
		font-family: var(--font-display);
		color: #fff;
	}
</style>
