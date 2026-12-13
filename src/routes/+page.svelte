<script lang="ts">
	import { resolve } from '$app/paths';

	// Sources become links as their routes land (M2 Goodreads, M3 Strava, M5 Letterboxd).
	const sources = [
		{
			id: 'goodreads',
			name: 'Goodreads',
			blurb: 'Your year in books, in the colours of your covers.',
			href: resolve('/goodreads')
		},
		{ id: 'strava', name: 'Strava', blurb: 'Your year in sport, as a race bib.' },
		{ id: 'letterboxd', name: 'Letterboxd', blurb: 'Your year in film.' }
	];
</script>

<svelte:head>
	<title>Wrapped for anything</title>
	<meta
		name="description"
		content="Turn your own data export into Instagram Story cards. Everything stays in your browser."
	/>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-xl flex-col gap-10 px-6 py-16">
	<header class="flex flex-col gap-3">
		<h1 class="text-4xl font-bold tracking-tight">Wrapped for anything</h1>
		<p class="text-lg text-white/70">
			Your year-end wrap as Story cards, made from your own data export. Everything is parsed and
			drawn in your browser; nothing is uploaded.
		</p>
	</header>

	<ul class="flex flex-col gap-3">
		{#each sources as source (source.id)}
			{@const inner = { name: source.name, blurb: source.blurb }}
			<li>
				{#if 'href' in source}
					<a
						href={source.href}
						class="flex items-center justify-between rounded-2xl border border-white/15 px-5 py-4 transition-colors hover:border-white/40 hover:bg-white/5"
					>
						<span class="flex flex-col">
							<span class="text-xl font-semibold">{inner.name}</span>
							<span class="text-white/60">{inner.blurb}</span>
						</span>
						<span aria-hidden="true" class="text-xl">→</span>
					</a>
				{:else}
					<div
						class="flex items-center justify-between rounded-2xl border border-white/10 px-5 py-4 opacity-50"
					>
						<span class="flex flex-col">
							<span class="text-xl font-semibold">{inner.name}</span>
							<span class="text-white/60">{inner.blurb}</span>
						</span>
						<span class="text-sm text-white/50">soon</span>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</main>
