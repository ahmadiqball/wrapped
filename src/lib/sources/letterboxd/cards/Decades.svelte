<!-- C: films by release decade, a row of poster dots per decade. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { filmsOfDecade } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();
	const rows = $derived(
		stats.decades.map((d) => ({ ...d, films: filmsOfDecade(stats, d.decade) }))
	);
	// Largest dot size at which every decade's dots, wrapped onto as many lines as they need,
	// fit the space under the headline.
	const WIDTH = 780;
	const HEIGHT = 760;
	const ROW_GAP = 22;
	const size = $derived.by(() => {
		for (let d = 96; d > 14; d -= 2) {
			const gap = Math.round(d / 8);
			const perLine = Math.max(1, Math.floor((WIDTH + gap) / (d + gap)));
			const lines = rows.reduce((n, r) => n + Math.ceil(r.films.length / perLine), 0);
			if (lines * (d + gap) - gap + (rows.length - 1) * ROW_GAP <= HEIGHT) return d;
		}
		return 14;
	});
	const peak = $derived(rows.reduce((a, b) => (b.films.length > a.films.length ? b : a), rows[0]));
</script>

<Backdrop {stats} />

<div class="centred">
	<h1 class="head" data-enter>{stats.oldest?.year} to {stats.newest?.year}.</h1>
</div>
<p class="meta" data-enter style="--enter-i: 1">
	Mostly the {peak.decade}s, but you went back as far as <b>{stats.oldest?.name}</b>.
</p>

<div class="rows" data-enter style="--enter-i: 2">
	{#each rows as r (r.decade)}
		<div class="row" class:peak={r === peak} style:--size="{size}px">
			<span>{r.decade}s</span>
			<div class="dots" style:gap="{Math.round(size / 8)}px">
				{#each r.films as f (f.key)}
					<Poster
						{stats}
						film={f}
						class="round"
						label={false}
						style="width: {size}px; height: {size}px; flex: none"
					/>
				{/each}
			</div>
		</div>
	{/each}
</div>

<style>
	.head {
		font-size: 136px;
	}

	.rows {
		display: flex;
		flex-direction: column;
		gap: 22px;
		width: 100%;
	}

	.row {
		display: flex;
		align-items: flex-start;
		gap: 24px;
	}

	.row span {
		width: 132px;
		flex: none;
		line-height: var(--size);
		font: 800 32px/1 var(--font-display);
		text-align: right;
		color: var(--card-muted);
	}

	.peak span {
		color: var(--lb-green);
	}

	.dots {
		display: flex;
		flex-wrap: wrap;
		width: 780px;
	}
</style>
