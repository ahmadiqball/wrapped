<!-- Your top books (up to five): a fan of covers with number one in front, then the ranking. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import CoverFan from '../ui/CoverFan.svelte';
	import Star from '../ui/Star.svelte';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats, year }: CardProps<GoodreadsStats> = $props();
	const l = $derived(look(stats, stats.top));
</script>

<div class="top" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Your top {stats.top.length} of {year}</p>

	<div class="fan" data-enter style="--enter-i: 1">
		<CoverFan books={stats.top} covers={stats.covers} width={230} step={9} leadFirst />
	</div>

	<ol data-enter style="--enter-i: 2">
		{#each stats.top as book, i (book.title)}
			<li>
				<span class="rank" class:first={i === 0}>{i + 1}</span>
				<span class="info">
					<span class="title clamp-1">{book.shortTitle}</span>
					<span class="author clamp-1">{book.author}</span>
				</span>
				<span class="rating">{book.myRating}<Star /></span>
			</li>
		{/each}
	</ol>
</div>

<style>
	.top {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 44px;
	}

	.label {
		text-align: center;
	}

	.fan {
		display: flex;
		justify-content: center;
	}

	ol {
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: 32px;
		padding: 20px 0;
	}

	li + li {
		border-top: 2px solid var(--line);
	}

	.rank {
		width: 48px;
		flex: none;
		font: 900 56px/1 var(--font-ui);
		color: var(--card-muted);
	}

	.rank.first {
		color: var(--accent);
	}

	.info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.title {
		font: 900 40px/1.1 var(--font-ui);
	}

	.author {
		font: 700 28px/1.1 var(--font-ui);
		color: var(--card-muted);
	}

	.rating {
		flex: none;
		font: 900 40px/1 var(--font-ui);
	}

	.rating :global(.star) {
		color: var(--accent);
	}
</style>
