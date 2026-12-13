<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats }: CardProps<GoodreadsStats> = $props();
	// skip() guarantees two different publication years.
	const tm = $derived(stats.timeMachine!);
	const ends = $derived([
		['oldest', tm.oldest, -3],
		['newest', tm.newest, 3]
	] as const);
	const l = $derived(look(stats, [tm.oldest, tm.newest]));
</script>

<div class="tm" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Time machine</p>

	<h2 class="headline" data-enter style="--enter-i: 1">
		{tm.span} years<br /><em>apart.</em>
	</h2>

	<div class="ends" data-enter style="--enter-i: 2">
		{#each ends as [label, book, tilt] (label)}
			<div class="end">
				<Cover {book} covers={stats.covers} width={240} {tilt} />
				<p class="year">{book.publishedYear}</p>
				<p class="title clamp-2">{book.shortTitle}</p>
				<p class="author clamp-1">{book.author}</p>
			</div>
		{/each}
	</div>

	<p class="caption" data-enter style="--enter-i: 3">Your oldest and newest reads of the year.</p>
</div>

<style>
	.tm {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 40px;
	}

	.ends {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 48px;
	}

	.end {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
	}

	.end :global(.cover) {
		margin-bottom: 24px;
		box-shadow: 0 40px 70px -24px rgb(0 0 0 / 0.7);
	}

	.year {
		font: 900 96px/1 var(--font-ui);
		letter-spacing: -0.03em;
		color: var(--accent);
	}

	.title {
		font: 900 36px/1.15 var(--font-ui);
	}

	.author {
		font: 700 28px/1.1 var(--font-ui);
		color: var(--card-muted);
	}
</style>
