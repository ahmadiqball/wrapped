<!-- What you watched: top genres as bars of poster dots, and how many countries they came from. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { countries, genres, listOf, words } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();

	const top = $derived(genres(stats).slice(0, 5));
	const most = $derived(Math.max(1, ...top.map((g) => g.films.length)));
	const places = $derived(countries(stats));
	const COLOURS = ['var(--lb-orange)', 'var(--lb-green)', 'var(--lb-blue)'];
</script>

<Backdrop {stats} />

<div class="genres">
	<p class="label" data-enter>What you watched</p>
	<h1 class="head" data-enter style="--enter-i: 1">
		Mostly {top[0]?.name ?? 'film'}.
	</h1>

	<div class="rows" data-enter style="--enter-i: 2">
		{#each top as g, i (g.name)}
			<div class="row">
				<span class="name">{g.name}</span>
				<div
					class="bar"
					style:width="{(g.films.length / most) * 100}%"
					style:background={COLOURS[i % 3]}
				>
					<b>{g.films.length}</b>
				</div>
				<span class="dots">
					{#each g.films.slice(0, 3) as f (f.key)}
						<Poster
							{stats}
							film={f}
							class="round"
							label={false}
							style="width: 64px; height: 64px"
						/>
					{/each}
				</span>
			</div>
		{/each}
	</div>

	{#if places.length}
		<p class="meta" data-enter style="--enter-i: 3">
			{#if places.length === 1}
				All from {places[0].name}.
			{:else}
				From <b>{words(places.length)} countries</b>, most of all {listOf(
					places.slice(0, 3).map((p) => p.name)
				)}.
			{/if}
		</p>
	{/if}
</div>

<style>
	.genres {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 52px;
	}

	.rows {
		display: flex;
		flex-direction: column;
		gap: 22px;
	}

	.row {
		display: grid;
		grid-template-columns: 330px 1fr 150px;
		align-items: center;
		gap: 20px;
	}

	.bar {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		box-sizing: border-box;
		min-width: 96px;
		height: 90px;
		padding: 0 26px;
		border-radius: 999px;
		color: #14181c;
	}

	.name {
		font: 800 40px/1.1 var(--font-display);
		text-transform: capitalize;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.bar b {
		font: 800 44px/1 var(--font-display);
	}

	.dots {
		display: flex;
	}

	.dots :global(.round) {
		margin-right: -16px;
		border-radius: 50%;
		box-shadow: 0 0 0 4px #14181c;
	}
</style>
