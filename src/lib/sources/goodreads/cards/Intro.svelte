<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import CoverFan from '../ui/CoverFan.svelte';
	import { fmt } from '../ui/layout';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats, year }: CardProps<GoodreadsStats> = $props();

	// The last seven books of the year, most recent in front.
	const fan = $derived(stats.books.slice(-7));
	const l = $derived(look(stats, fan));
</script>

<div class="intro" style:--accent={l.accent}>
	<Backdrop look={l} />

	<div class="fan" data-enter>
		<CoverFan books={fan} covers={stats.covers} width={230} step={6} />
	</div>

	<div class="text">
		<p class="label" data-enter style="--enter-i: 1">Your {year} in books</p>
		<p class="n" data-enter style="--enter-i: 2">{stats.count}</p>
		<p class="w" data-enter style="--enter-i: 3">{stats.count === 1 ? 'book' : 'books'} read</p>
		{#if stats.pages.total > 0}
			<p class="caption" data-enter style="--enter-i: 4">
				{fmt(stats.pages.total)} pages of other people's worlds.
			</p>
		{/if}
	</div>
</div>

<style>
	.intro {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 56px;
		text-align: center;
	}

	.text {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.n {
		margin-top: 28px;
		font: 900 300px/0.85 var(--font-ui);
		letter-spacing: -0.04em;
	}

	.w {
		margin-top: 8px;
		font: 900 84px/1 var(--font-display);
		color: var(--accent);
	}

	.caption {
		margin-top: 36px;
	}
</style>
