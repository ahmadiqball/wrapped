<!-- The sign-off over the year's full shelf: every cover, filling the card, columns sliding. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import { colourOf, look } from '../ui/look';

	let { stats, year }: CardProps<GoodreadsStats> = $props();

	const COLS = 7;
	const ROWS = 9;
	const l = $derived(look(stats, stats.top.length ? stats.top : stats.books.slice(0, 4)));
	// Enough covers to fill the card while the columns slide; repeats are spread apart.
	const columns = $derived.by(() => {
		const all = stats.books;
		if (!all.length) return [];
		return Array.from({ length: COLS }, (_, c) =>
			Array.from({ length: ROWS }, (_, r) => all[((r * COLS + c) * 5) % all.length])
		);
	});
</script>

<div class="bleed shelf" style:background={l.deep} aria-hidden="true">
	<div class="tiles">
		{#each columns as column, c (c)}
			<div class="col moves">
				{#each column as book, i (i)}
					{@const src = book.isbn13 ? stats.covers[book.isbn13] : undefined}
					<span
						class="tile"
						style:background-color={colourOf(stats, book)}
						style:background-image={src ? `url("${src}")` : undefined}
					></span>
				{/each}
			</div>
		{/each}
	</div>
	<div class="shade" style:--deep={l.deep}></div>
</div>

<div class="outro" style:--accent={l.accent}>
	<h2 class="headline" data-enter>
		That was<br /><em>{year}.</em>
	</h2>
	<p class="caption" data-enter style="--enter-i: 1">
		{stats.count}
		{stats.count === 1 ? 'book' : 'books'}. On to the next one.
	</p>
</div>

<style>
	.shelf {
		overflow: hidden;
	}

	.tiles {
		position: absolute;
		top: -700px;
		left: -300px;
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 18px;
		width: 1700px;
		transform: rotate(-8deg);
	}

	.col {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.tile {
		aspect-ratio: 2 / 3;
		border-radius: 12px;
		background-position: center;
		background-size: cover;
		box-shadow: 0 10px 24px rgb(0 0 0 / 0.35);
	}

	/* Darkest where the words sit, so they read over any covers. */
	.shade {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(
				ellipse 85% 40% at 50% 50%,
				color-mix(in oklab, var(--deep) 92%, transparent),
				transparent
			),
			linear-gradient(
				to bottom,
				color-mix(in oklab, var(--deep) 55%, transparent) 0%,
				color-mix(in oklab, var(--deep) 62%, transparent) 70%,
				color-mix(in oklab, var(--deep) 96%, transparent) 86%
			);
	}

	.outro {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 40px;
		text-align: center;
	}

	.headline {
		font-size: 150px;
	}

	/* Neighbouring columns slide opposite ways. */
	:global(.animate) .col {
		animation: shelf-slide 7s ease-in-out infinite alternate;
	}

	:global(.animate) .col:nth-child(even) {
		animation-direction: alternate-reverse;
	}

	@keyframes shelf-slide {
		from {
			transform: translateY(-240px);
		}
		to {
			transform: translateY(240px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.animate) .col {
			animation: none;
		}
	}
</style>
