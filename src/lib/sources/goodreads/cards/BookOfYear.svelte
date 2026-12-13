<!-- Your number one: the top of `stats.top`, on its own cover's colours. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import Stars from '../ui/Stars.svelte';
	import Star from '../ui/Star.svelte';
	import { fitFont } from '../ui/layout';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats, year }: CardProps<GoodreadsStats> = $props();
	// skip() guarantees at least one rated book.
	const book = $derived(stats.top[0]);
	const l = $derived(look(stats, [book]));
</script>

<div class="boy" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Your book of {year}</p>

	<div class="stage" data-enter style="--enter-i: 1">
		<Cover {book} covers={stats.covers} width={440} />
	</div>

	<div class="text" data-enter style="--enter-i: 2">
		<p class="title clamp-2" style:font-size="{fitFont(book.shortTitle, 1700, 88, 0.6)}px">
			{book.shortTitle}
		</p>
		<p class="author">{book.author}</p>
		<div class="ratings">
			<Stars value={book.myRating ?? 0} size={52} color="var(--accent)" />
			{#if book.averageRating !== null}
				<span class="crowd">everyone {book.averageRating.toFixed(2)}<Star /></span>
			{/if}
		</div>
	</div>
</div>

<style>
	.boy {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 48px;
		text-align: center;
	}

	.stage :global(.cover) {
		box-shadow: 0 50px 90px -30px rgb(0 0 0 / 0.75);
	}

	.text {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
	}

	.title {
		font-family: var(--font-display);
		font-weight: 900;
		line-height: 1.1;
	}

	.author {
		font: 700 38px/1 var(--font-ui);
		color: var(--soft);
	}

	.ratings {
		display: flex;
		align-items: center;
		gap: 30px;
		margin-top: 14px;
	}

	.crowd {
		font: 700 32px/1 var(--font-ui);
		color: var(--card-muted);
	}
</style>
