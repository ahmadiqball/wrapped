<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import CoverFan from '../ui/CoverFan.svelte';
	import { monthName } from '../ui/layout';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats }: CardProps<GoodreadsStats> = $props();

	const max = $derived(Math.max(...stats.months, 1));
	const top = $derived(stats.busiestMonth ?? 0);
	const topBooks = $derived(
		stats.books.filter((b) => Number(b.dateRead.slice(5, 7)) - 1 === top).slice(0, 5)
	);
	const rest = $derived(((stats.count - stats.months[top]) / 11).toFixed(1));
	const l = $derived(look(stats, topBooks));
	const BAR_H = 340;
</script>

<div class="pace" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Month by month</p>

	<h2 class="headline" data-enter style="--enter-i: 1">
		{monthName(top)} was<br /><em>a lot.</em>
	</h2>

	<div class="bars" data-enter style="--enter-i: 2">
		{#each stats.months as n, m (m)}
			<div class="col" class:top={m === top}>
				{#if m === top}<span class="tag">{n}</span>{/if}
				<span class="bar" style:height="{Math.max(0.06, n / max) * BAR_H}px"></span>
				<span class="mo">{monthName(m).slice(0, 1)}</span>
			</div>
		{/each}
	</div>

	<div class="month" data-enter style="--enter-i: 3">
		<CoverFan books={topBooks} covers={stats.covers} width={130} step={8} />
		<p class="caption">
			{stats.months[top]} books in {monthName(top)}. The other months averaged {rest}.
		</p>
	</div>
</div>

<style>
	.pace {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 40px;
	}

	.headline {
		font-size: 116px;
	}

	.bars {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		gap: 16px;
		align-items: end;
		padding-top: 70px;
	}

	.col {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18px;
	}

	.bar {
		width: 100%;
		border-radius: 999px;
		background: var(--line);
	}

	.top .bar {
		background: var(--accent);
	}

	.mo {
		font: 900 28px/1 var(--font-ui);
		color: var(--card-muted);
	}

	.top .mo {
		color: var(--accent);
	}

	.tag {
		position: absolute;
		bottom: calc(100% + 14px);
		font: 900 56px/1 var(--font-ui);
		color: var(--accent);
	}

	.month {
		display: flex;
		align-items: center;
		gap: 30px;
		margin-top: 10px;
	}

	.month .caption {
		font-size: 38px;
	}
</style>
