<!-- The year as a cinema ticket: the film of the year is the feature, every fact a line on the stub, and the barcode is your films' poster colours. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { fitFont, fmt } from '../ui/derive';
	import { recap } from '../ui/recap';

	let { stats, year }: CardProps<LetterboxdStats> = $props();
	const r = $derived(recap(stats));
	/** As many genres as read well on one line. */
	const genres = $derived(
		r.genres.filter((_, i) => i === 0 || r.genres.slice(0, i + 1).join(', ').length <= 30)
	);
	const rows = $derived(
		[
			['Films', fmt(r.films)],
			r.hours !== null ? ['Hours', fmt(r.hours)] : null,
			r.average !== null ? ['Average rating', `${r.average.toFixed(1)}★`] : null,
			r.director ? ['Favorite director', r.director.name] : null,
			genres.length
				? [genres.length > 1 ? 'Favorite genres' : 'Favorite genre', genres.join(', ')]
				: null,
			r.month ? ['Busiest month', r.month] : null,
			['Viewer type', r.type.replace('The ', '')]
		].filter((x): x is [string, string] => x !== null)
	);
	// A barcode from the year's films: one bar per film, its poster colour.
	const bars = $derived(stats.films.slice(0, 60).map((f) => stats.tones[f.key]?.base ?? '#14181c'));
</script>

<Backdrop {stats} />

<div class="b">
	<div class="ticket" class:featured={r.best} data-enter>
		<div class="top">
			<p class="heading">Cinema ticket</p>
			<p class="yr">Seen in {year}</p>
		</div>
		{#if r.best}
			<div class="feature">
				<Poster
					{stats}
					film={r.best}
					style="flex: none; width: 150px; height: 225px; border-radius: 8px"
				/>
				<div>
					<p class="k">Feature presentation</p>
					<p class="name" style:font-size="{fitFont(r.best.name, 900, 60, 0.5)}px">{r.best.name}</p>
				</div>
			</div>
		{/if}
		<dl>
			{#each rows as [k, v] (k)}
				<div>
					<dt>{k}</dt>
					<i></i>
					<dd style:font-size="{fitFont(v, 420, 36, 0.5)}px">{v}</dd>
				</div>
			{/each}
		</dl>
		<div class="code">
			{#each bars as c, i (i)}<i style:background={c}></i>{/each}
		</div>
	</div>
</div>

<style>
	.b {
		flex: 1;
		display: grid;
		place-items: center;
	}
	.ticket {
		position: relative;
		width: 820px;
		padding: 46px 54px 40px;
		background: #f4efe6;
		color: #14181c;
		border-radius: 26px;
		rotate: -2deg;
		/* The notches sit on a dashed line, where a real ticket tears. */
		--tear: 130px;
		box-shadow: 0 40px 80px rgb(0 0 0 / 0.55);
		mask:
			radial-gradient(circle 30px at 0 var(--tear), #0000 98%, #000) left / 51% 100% no-repeat,
			radial-gradient(circle 30px at 100% var(--tear), #0000 98%, #000) right / 51% 100% no-repeat;
	}
	.featured {
		--tear: 417px;
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding-bottom: 26px;
		border-bottom: 3px dashed #14181c55;
	}
	.heading,
	.yr {
		white-space: nowrap;
	}
	.heading {
		font: 800 56px/1 var(--font-display);
		letter-spacing: -0.02em;
		text-transform: uppercase;
		color: #ff8000;
	}
	.yr {
		font: 700 26px/1 var(--font-display);
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
	.feature {
		display: flex;
		align-items: center;
		gap: 30px;
		padding: 30px 0;
		border-bottom: 3px dashed #14181c55;
	}
	.k {
		font: 800 22px/1 var(--font-display);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #14181c99;
	}
	.name {
		margin-top: 12px;
		font: 800 60px/1 var(--font-display);
		letter-spacing: -0.03em;
		text-wrap: balance;
		/* Never taller than the poster, or the notches would miss their line. */
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		padding-bottom: 0.12em;
	}
	dl {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 30px 0;
	}
	/* One line per fact, joined by dots. Long values get smaller instead of wrapping. */
	dl div {
		display: flex;
		gap: 12px;
		align-items: baseline;
		font: 700 36px/1.1 var(--font-display);
		white-space: nowrap;
	}
	dl i {
		flex: 1;
		height: 4px;
		background: radial-gradient(circle, #14181c55 1.5px, transparent 2px) 0 0 / 14px 4px repeat-x;
	}
	dt {
		color: #14181c99;
	}
	.code {
		display: flex;
		gap: 3px;
		height: 90px;
	}
	.code i {
		flex: 1;
	}
</style>
