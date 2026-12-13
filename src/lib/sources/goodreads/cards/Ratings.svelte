<!-- How you rated the year: one bar per star level, with the covers that earned it. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import Star from '../ui/Star.svelte';
	import Backdrop from '../ui/Backdrop.svelte';
	import { look } from '../ui/look';
	import { ratingLevels } from '../ui/layout';

	let { stats }: CardProps<GoodreadsStats> = $props();

	const levels = $derived(ratingLevels(stats.books));
	const rated = $derived(levels.reduce((n, l) => n + l.books.length, 0));
	const most = $derived(Math.max(1, ...levels.map((l) => l.books.length)));
	const l = $derived(look(stats, stats.top.slice(0, 3)));
	const generous = $derived(
		rated ? levels.filter((l) => l.stars >= 4).reduce((n, l) => n + l.books.length, 0) / rated : 0
	);
</script>

<div class="ratings" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>How you rated</p>
	<h2 class="headline" data-enter style="--enter-i: 1">
		{#if generous >= 0.75}
			Easy to <em>please.</em>
		{:else if generous >= 0.45}
			Fair, <em>mostly.</em>
		{:else}
			A tough <em>crowd.</em>
		{/if}
	</h2>

	<div class="bars" data-enter style="--enter-i: 2">
		{#each levels as level (level.stars)}
			<div class="level">
				<span class="stars">{level.stars}<Star size="34px" /></span>
				<div class="track">
					<div
						class="bar"
						style:width="max({(level.books.length / most) * 100}%, {Math.min(
							level.books.length,
							4
						) *
							60 +
							16}px)"
					></div>
					<span class="covers">
						{#each level.books.slice(0, 4) as book (book.title)}
							<Cover {book} covers={stats.covers} width={52} />
						{/each}
					</span>
				</div>
				<b>{level.books.length}</b>
			</div>
		{/each}
	</div>

	<p class="caption" data-enter style="--enter-i: 3">
		{rated} rated {rated === 1 ? 'book' : 'books'}, {Math.round(generous * 100)}% of them four stars
		or more.
	</p>
</div>

<style>
	.ratings {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 48px;
	}

	.bars {
		display: flex;
		flex-direction: column;
		gap: 26px;
	}

	.level {
		display: grid;
		grid-template-columns: 96px 1fr 80px;
		align-items: center;
		gap: 24px;
	}

	.stars {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font: 900 44px/1 var(--font-ui);
		color: var(--accent);
	}

	.track {
		position: relative;
		height: 96px;
	}

	.bar {
		height: 100%;
		min-width: 8px;
		border-radius: 14px;
		background: color-mix(in oklab, var(--accent) 34%, transparent);
	}

	.covers {
		position: absolute;
		inset: 9px auto 9px 12px;
		display: flex;
		gap: 8px;
	}

	.level b {
		font: 900 56px/1 var(--font-ui);
		text-align: right;
	}
</style>
