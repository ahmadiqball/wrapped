<!--
	A poster as a background image, so it can be cropped to any shape (strip, circle, hero).
	A film with no poster anywhere gets a title card instead: its name set on a colour picked
	from the title (the poster's own colour if one was ever seen), or its first letter when the
	poster is a small dot. Text sizes follow the box, via container units.
-->
<script lang="ts">
	import type { FilmRef, LetterboxdStats } from '../types';

	interface Props {
		stats: LetterboxdStats;
		film: FilmRef | null | undefined;
		class?: string;
		style?: string;
		/** background-position; posters keep faces and titles in the upper part. */
		position?: string;
		/** Title on the card when there's no poster; off for small dots, which get an initial. */
		label?: boolean;
	}

	let {
		stats,
		film,
		class: cls = '',
		style = '',
		position = 'center 25%',
		label = true
	}: Props = $props();

	// Deep versions of Letterboxd's orange, green and blue, plus two neutrals.
	const CARDS = ['#8a3d00', '#00753a', '#1f6a8c', '#3a4452', '#5a3d6b'];

	const src = $derived(film ? stats.posters[film.key] : undefined);
	const colour = $derived.by(() => {
		if (!film) return '#2c3440';
		const tone = stats.tones[film.key]?.base;
		if (tone) return tone;
		let h = 0;
		for (const ch of film.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
		return CARDS[h % CARDS.length];
	});
	const initial = $derived(
		film?.name.replace(/^(the|a|an)\s+/i, '').match(/\p{L}|\p{N}/u)?.[0] ?? ''
	);
</script>

<div
	class="poster {cls}"
	class:blank={!src}
	{style}
	style:background-image={src ? `url("${src}")` : undefined}
	style:background-color={colour}
	style:background-position={position}
>
	{#if !src && film}
		{#if label}
			<span class="title">{film.name}</span>
			{#if film.year}<span class="year">{film.year}</span>{/if}
		{:else}
			<span class="initial">{initial}</span>
		{/if}
	{/if}
</div>

<style>
	.poster {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4cqw;
		overflow: hidden;
		container-type: size;
		background-size: cover;
	}

	/* A soft light from the top, so a blank card reads as a poster, not a gap. */
	.blank {
		background-image: radial-gradient(120% 80% at 50% 0%, rgb(255 255 255 / 0.18), transparent 70%);
	}

	.title {
		padding: 0 9cqw;
		font: 800 clamp(10px, 13cqw, 120px) / 1.02 var(--font-display);
		letter-spacing: -0.02em;
		text-align: center;
		text-wrap: balance;
		color: #fff;
	}

	.year {
		font: 600 clamp(8px, 7cqw, 48px) / 1 var(--font-display);
		color: rgb(255 255 255 / 0.65);
	}

	.initial {
		font: 800 55cqh/1 var(--font-display);
		color: rgb(255 255 255 / 0.9);
	}
</style>
