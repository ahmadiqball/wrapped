<!-- The whole year on one screen: the book of the year and every headline number. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import Stars from '../ui/Stars.svelte';
	import Backdrop from '../ui/Backdrop.svelte';
	import { fitFont, fmt, monthName } from '../ui/layout';
	import { look } from '../ui/look';

	let { stats, year }: CardProps<GoodreadsStats> = $props();

	const best = $derived(stats.top[0] ?? stats.books[0]);
	const l = $derived(look(stats, best ? [best] : []));
	const facts = $derived(
		[
			[fmt(stats.count), stats.count === 1 ? 'book' : 'books'],
			stats.pages.total ? [fmt(stats.pages.total), 'pages'] : null,
			stats.pages.total ? [fmt(Math.round(stats.pages.total / 60)), 'hours, roughly'] : null,
			stats.averageRating !== null ? [`${stats.averageRating.toFixed(1)}★`, 'your average'] : null,
			stats.topAuthor ? [stats.topAuthor.name, 'top author'] : null,
			stats.busiestMonth !== null ? [monthName(stats.busiestMonth), 'busiest month'] : null
		].filter((f): f is [string, string] => f !== null)
	);
</script>

<div class="glance" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Your {year} at a glance</p>

	{#if best}
		<div class="best" data-enter style="--enter-i: 1">
			<Cover book={best} covers={stats.covers} width={250} tilt={-3} />
			<div class="what">
				<p class="k">{stats.top[0] ? 'Book of the year' : 'First book'}</p>
				<p class="title clamp-2">{best.shortTitle}</p>
				<p class="by clamp-1">{best.author}</p>
				{#if best.myRating}<Stars value={best.myRating} size={46} color="var(--accent)" />{/if}
			</div>
		</div>
	{/if}

	<div class="facts" data-enter style="--enter-i: 2">
		{#each facts as [value, label] (label)}
			<div>
				<b class="clamp-1" style:font-size="{fitFont(value, 440, 72, 0.56)}px">{value}</b>
				<span>{label}</span>
			</div>
		{/each}
	</div>
</div>

<style>
	.glance {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 56px;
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

	.k {
		font: 900 24px/1 var(--font-ui);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		color: var(--card-muted);
	}

	.title {
		font: 900 64px/1.05 var(--font-display);
	}

	.by {
		font: 700 34px/1.2 var(--font-ui);
		color: var(--soft);
	}

	.facts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 40px 36px;
		padding-top: 44px;
		border-top: 2px solid var(--line);
	}

	.facts div {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}

	.facts b {
		font: 900 72px/1.05 var(--font-ui);
		letter-spacing: -0.02em;
		color: var(--accent);
	}

	.facts span {
		font: 700 28px/1.2 var(--font-ui);
		color: var(--soft);
	}
</style>
