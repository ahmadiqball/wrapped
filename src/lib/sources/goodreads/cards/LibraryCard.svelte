<!-- The year as a library checkout card: ruled lines for every fact, a "read" stamp, and a strip of your covers' colours along the bottom. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Cover from '../ui/Cover.svelte';
	import { fitFont, fmt } from '../ui/layout';
	import { colourOf, look } from '../ui/look';
	import { recap } from '../ui/recap';

	let { stats, year }: CardProps<GoodreadsStats> = $props();
	const r = $derived(recap(stats));
	const l = $derived(look(stats, stats.top.slice(0, 3)));
	// The next highest-rated books after the book of the year; four stars and up only.
	const loved = $derived(r.top.filter((b) => b !== r.best && (b.myRating ?? 0) >= 4).slice(0, 2));
	/** Both if they share one line, else the first. */
	const alsoLoved = $derived.by(() => {
		const names = loved.map((b) => b.shortTitle);
		const both = names.join(', ');
		return both.length <= 32 ? both : names[0];
	});
	// Short values first, so the stamp beside them never lands on a name or title.
	const rows = $derived(
		[
			['Books', fmt(r.books)],
			r.pages ? ['Pages', fmt(r.pages)] : null,
			r.pages ? ['Hours', fmt(r.hours)] : null,
			r.average !== null ? ['Average rating', `${r.average.toFixed(1)}★`] : null,
			r.month ? ['Busiest month', r.month] : null,
			['Reader type', r.type.replace(/^The /, '')],
			r.author ? ['Favorite author', r.author.name] : null,
			loved.length ? ['Also loved', alsoLoved] : null,
			r.longest ? ['Longest book', r.longest.shortTitle] : null
		].filter((x): x is [string, string] => x !== null)
	);
	const spines = $derived(stats.books.slice(0, 60).map((b) => colourOf(stats, b)));
</script>

<Backdrop look={l} />

<div class="wrap">
	<div class="slip" data-enter>
		<div class="top">
			<p class="title">Library card</p>
			<p class="yr">Read in {year}</p>
		</div>
		{#if r.best}
			<div class="feature">
				<Cover book={r.best} covers={stats.covers} width={140} />
				<div>
					<p class="k">Book of the year</p>
					<p
						class="name clamp-2"
						style:font-size="{Math.max(36, fitFont(r.best.shortTitle, 1000, 52, 0.56))}px"
					>
						{r.best.shortTitle}
					</p>
					<p class="by clamp-1">{r.best.author}</p>
				</div>
			</div>
		{/if}
		<div class="facts">
			<dl>
				{#each rows as [k, v] (k)}
					<div>
						<dt>{k}</dt>
						<dd style:font-size="{Math.max(25, fitFont(v, 444, 34, 0.54))}px">{v}</dd>
					</div>
				{/each}
			</dl>
			<p class="stamp">Read<br /><b>{r.books}</b></p>
		</div>
		<div class="spines">
			{#each spines as c, i (i)}<i style:background={c}></i>{/each}
		</div>
	</div>
</div>

<style>
	.wrap {
		flex: 1;
		display: grid;
		place-items: center;
	}
	.slip {
		position: relative;
		width: 820px;
		padding: 46px 54px 40px;
		background: #f6efe1;
		color: #2a211a;
		border-radius: 10px;
		rotate: 2deg;
		box-shadow: 0 40px 80px rgb(0 0 0 / 0.5);
		/* The ruled lines of a checkout card. */
		background-image: linear-gradient(transparent 63px, #b8a58c66 64px);
		background-size: 100% 64px;
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding-bottom: 22px;
		border-bottom: 4px double #8c2f1f;
		white-space: nowrap;
		background: #f6efe1;
	}
	.title {
		font: 900 54px/1 var(--font-display);
		color: #8c2f1f;
	}
	.yr {
		font: 900 24px/1 var(--font-ui);
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.feature {
		display: flex;
		align-items: center;
		gap: 30px;
		padding: 28px 0;
		background: #f6efe1;
		border-bottom: 2px solid #b8a58c;
	}
	.k {
		font: 900 22px/1 var(--font-ui);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #2a211a99;
	}
	.name {
		margin-top: 10px;
		font: 900 52px/1.2 var(--font-display);
		text-wrap: balance;
	}
	.by {
		font: 700 28px/1.3 var(--font-ui);
		color: #2a211aaa;
	}
	dl {
		display: flex;
		flex-direction: column;
		padding: 14px 0 26px;
	}
	dl div {
		display: flex;
		align-items: center;
		gap: 24px;
		height: 62px;
		border-bottom: 2px solid #b8a58c88;
		font: 700 34px/1.3 var(--font-ui);
		background: #f6efe1;
	}
	dt {
		flex: none;
		width: 244px;
		color: #2a211a99;
	}
	dd {
		flex: 1;
		font-family: var(--font-display);
		font-weight: 900;
		min-width: 0;
		/* One line each: long values get smaller, and only the very longest are cut. */
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.spines {
		display: flex;
		gap: 3px;
		height: 80px;
	}
	.spines i {
		flex: 1;
		border-radius: 3px 3px 0 0;
	}
	/* Stamped beside the short number rows, so it never lands on a title. */
	.facts {
		position: relative;
	}
	.stamp {
		position: absolute;
		right: 6px;
		top: 34px;
		padding: 14px 22px;
		border: 6px solid #c0392b;
		border-radius: 18px;
		rotate: -14deg;
		font: 900 30px/1 var(--font-ui);
		letter-spacing: 0.18em;
		text-align: center;
		text-transform: uppercase;
		color: #c0392b;
		opacity: 0.82;
		mix-blend-mode: multiply;
	}
	.stamp b {
		display: block;
		margin-top: 6px;
		font-size: 64px;
		letter-spacing: 0;
	}
</style>
