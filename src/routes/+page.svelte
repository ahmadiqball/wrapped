<script lang="ts">
	import Seo from '#lib/site/Seo.svelte';
	import { resolve } from '$app/paths';
	import Logo from '#lib/site/Logo.svelte';
	import Phone from '#lib/site/Phone.svelte';
	import { goodreadsFrames, letterboxdFrames, stravaFrames } from '#lib/site/previews.ts';

	// Films, books and sport take turns on the phone.
	const mixed = goodreadsFrames
		.flatMap((g, i) => [letterboxdFrames[i], g, stravaFrames[(i + 1) % stravaFrames.length]])
		.slice(0, 6);

	const sources = [
		{
			id: 'goodreads',
			name: 'Goodreads',
			blurb: 'Your year in books',
			href: resolve('/goodreads'),
			peek: [goodreadsFrames[0], goodreadsFrames[2]],
			tone: 'bg-linear-160 from-sun to-[#ff9a3c]'
		},
		{
			id: 'letterboxd',
			name: 'Letterboxd',
			blurb: 'Your year in film',
			href: resolve('/letterboxd'),
			peek: [letterboxdFrames[1], letterboxdFrames[3]],
			tone: 'bg-linear-160 from-coral to-[#d9365f] text-white'
		},
		{
			id: 'strava',
			name: 'Strava',
			blurb: 'Your year in sport',
			href: resolve('/strava'),
			peek: [stravaFrames[1], stravaFrames[3]],
			tone: 'bg-linear-160 from-[#3a4250] to-[#14161b] text-white'
		}
	];

	const how = [
		'Export your data from the site. Minutes for most, a few hours for Strava.',
		'Drop the file here. It never leaves your browser.',
		'Tap through your Stories, then share or save them.'
	];
</script>

<Seo
	title="Wrapped for anything"
	description="Turn your own data export into Instagram Story cards. Your data stays in your browser."
	image="og/home.jpg"
	alt="Your year, as Stories: sample cards for books, films and sport"
/>

<main class="mx-auto flex min-h-dvh max-w-6xl flex-col gap-10 px-5 pt-4 pb-16 sm:px-8">
	<header class="flex min-h-12 items-center"><Logo /></header>

	<section class="hero">
		<div class="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
			<h1 class="text-[clamp(2.9rem,10vw,6rem)] leading-[0.92] font-bold tracking-[-0.045em]">
				Your year,<br />as <span class="text-coral">Stories.</span>
			</h1>
			<p class="muted max-w-[34ch] text-lg leading-snug sm:text-xl">
				Books from Goodreads, films from Letterboxd, sport from Strava. Drop in your export and tap
				through your year, ready for Instagram. Your file is never uploaded.
			</p>
			<div class="flex flex-wrap justify-center gap-3 lg:justify-start">
				<a class="btn" href={resolve('/goodreads')}>Make my books wrap</a>
				<a class="btn-ghost" href={resolve('/letterboxd')}>Make my film wrap</a>
				<a class="btn-ghost" href={resolve('/strava')}>Make my sport wrap</a>
			</div>
		</div>

		<div class="stage">
			<img class="side left" src={goodreadsFrames[1].src} alt="" />
			<img class="side right" src={letterboxdFrames[2].src} alt="" />
			<div class="relative w-[13.5rem] sm:w-60"><Phone frames={mixed} every={2800} /></div>
		</div>
	</section>

	<ul class="grid gap-4 lg:grid-cols-3">
		{#each sources as s (s.id)}
			<li>
				<a href={s.href} class="source {s.tone}">
					<span class="go" aria-hidden="true">→</span>
					<span class="peek" aria-hidden="true">
						{#each s.peek as p (p.src)}<img src={p.src} alt="" />{/each}
					</span>
					<b class="text-[1.75rem] tracking-[-0.03em]">{s.name}</b>
					<span class="relative opacity-85">{s.blurb}</span>
				</a>
			</li>
		{/each}
	</ul>

	<section class="grid gap-4 md:grid-cols-3" aria-label="How it works">
		{#each how as step, i (i)}
			<p class="flex gap-3.5 leading-snug">
				<span
					class="grid size-9 flex-none -rotate-6 place-items-center rounded-full bg-sun text-lg font-bold"
					aria-hidden="true"
				>
					{i + 1}
				</span>
				<span class="pt-1.5">{step}</span>
			</p>
		{/each}
	</section>
</main>

<style>
	.hero {
		display: grid;
		gap: 2.5rem;
		justify-items: center;
		padding-top: 0.5rem;
	}
	.stage {
		position: relative;
		display: grid;
		place-items: center;
	}
	.side {
		position: absolute;
		top: 12%;
		width: 9rem;
		border-radius: 0.75rem;
		box-shadow: 0 20px 40px rgb(80 30 0 / 0.3);
	}
	.side.left {
		right: calc(50% + 4.5rem);
		rotate: -9deg;
	}
	.side.right {
		left: calc(50% + 4.5rem);
		rotate: 9deg;
	}
	@media (min-width: 64rem) {
		.hero {
			grid-template-columns: 1.15fr 1fr;
			align-items: center;
			justify-items: start;
			padding: 2rem 0 1rem;
		}
		.stage {
			justify-self: center;
		}
	}

	.source {
		position: relative;
		display: flex;
		min-height: 10.5rem;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
		border-radius: 1.6rem;
		padding: 1.25rem;
		transition:
			transform 0.2s,
			box-shadow 0.2s;
	}
	a.source:hover {
		transform: translateY(-4px) rotate(-1deg);
		box-shadow: 0 14px 30px rgb(80 30 0 / 0.25);
	}
	.source b,
	.source > span:last-child {
		position: relative;
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.12);
	}
	.go {
		position: absolute;
		top: 1.25rem;
		left: 1.25rem;
		display: grid;
		min-width: 2.75rem;
		height: 2.75rem;
		place-items: center;
		border-radius: 999px;
		background: var(--color-ink);
		color: #fff;
		font-size: 1.3rem;
		font-weight: 700;
	}
	.peek {
		position: absolute;
		top: -1.25rem;
		right: -0.75rem;
		display: flex;
		gap: 0.5rem;
		rotate: -8deg;
		transition: rotate 0.3s;
	}
	a.source:hover .peek {
		rotate: -4deg;
	}
	.peek img {
		width: 5.75rem;
		border-radius: 0.6rem;
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.35);
	}
	@media (prefers-reduced-motion: reduce) {
		.source,
		.peek {
			transition: none;
		}
	}
</style>
