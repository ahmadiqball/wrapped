<!-- The whole year on one screen: the film of the year and every headline number. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import Stars from '../ui/Stars.svelte';
	import { fitFont, fmt, hoursWatched, monthName, topDirector } from '../ui/derive';

	let { stats, year }: CardProps<LetterboxdStats> = $props();

	const best = $derived(stats.top[0] ?? null);
	const facts = $derived.by(() => {
		const hours = hoursWatched(stats);
		const director = topDirector(stats);
		return [
			[fmt(stats.films.length), stats.films.length === 1 ? 'film' : 'films'],
			stats.entries !== stats.films.length ? [fmt(stats.entries), 'screenings'] : null,
			hours !== null ? [fmt(hours), 'hours'] : null,
			stats.averageRating !== null ? [`${stats.averageRating.toFixed(1)}★`, 'your average'] : null,
			director ? [director.name, 'top director'] : null,
			stats.busiestMonth !== null ? [monthName(stats.busiestMonth), 'busiest month'] : null,
			stats.liked ? [`${fmt(stats.liked)}♥`, 'liked'] : null
		]
			.filter((f): f is [string, string] => f !== null)
			.slice(0, 6);
	});
</script>

<Backdrop {stats} />

<div class="glance">
	<p class="label" data-enter>Your {year} at a glance</p>

	{#if best}
		<div class="best" data-enter style="--enter-i: 1">
			<Poster {stats} film={best} class="poster-card" style="width: 250px; height: 375px" />
			<div class="what">
				<p class="k">Film of the year</p>
				<p class="title">{best.name}</p>
				{#if best.year}<p class="meta">{best.year}</p>{/if}
				{#if best.rating}<Stars rating={best.rating} size={44} />{/if}
			</div>
		</div>
	{/if}

	<div class="facts" data-enter style="--enter-i: 2">
		{#each facts as [value, label] (label)}
			<div>
				<b style:font-size="{fitFont(value, 440, 72, 0.56)}px">{value}</b>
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

	.best :global(.poster-card) {
		flex: none;
		border-radius: 16px;
		box-shadow: 0 20px 50px rgb(0 0 0 / 0.5);
	}

	.what {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}

	.k {
		font: 800 24px/1 var(--font-display);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		color: var(--lb-green);
	}

	.title {
		font: 800 68px/1 var(--font-display);
		letter-spacing: -0.03em;
		text-wrap: balance;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
	}

	.facts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 40px 36px;
		padding-top: 44px;
		border-top: 2px solid rgb(255 255 255 / 0.16);
	}

	.facts div {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}

	.facts b {
		font: 800 72px/1.05 var(--font-display);
		letter-spacing: -0.03em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.facts div:nth-child(3n + 1) b {
		color: var(--lb-orange);
	}

	.facts div:nth-child(3n + 2) b {
		color: var(--lb-green);
	}

	.facts div:nth-child(3n) b {
		color: var(--lb-blue);
	}

	.facts span {
		font: 600 28px/1.2 var(--font-display);
		color: var(--card-muted);
	}
</style>
