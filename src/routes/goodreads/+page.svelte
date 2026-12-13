<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import CardFrame from '#lib/core/CardFrame.svelte';
	import ScaledCard from '#lib/core/ScaledCard.svelte';
	import StoryViewer from '#lib/core/StoryViewer.svelte';
	import { visibleCards } from '#lib/core/deck.ts';
	import type { Deck } from '#lib/core/types.ts';
	import goodreads, {
		readYears,
		type GoodreadsBook,
		type GoodreadsStats
	} from '#lib/sources/goodreads/index.ts';
	import sampleUrl from '../../../tests/fixtures/goodreads-sample.csv?url';

	let records = $state.raw<GoodreadsBook[] | null>(null);
	let isSample = $state(false);
	let error = $state('');
	let dragging = $state(false);
	let picked = $state<number | null>(null);
	/** Covers and their colours, kept across years so switching year doesn't refetch. */
	let art = $state.raw<Pick<GoodreadsStats, 'covers' | 'tones'>>({ covers: {}, tones: {} });
	let coverProgress = $state<{ done: number; total: number } | null>(null);
	let viewing = $state<number | null>(null);
	let thumbW = $state(0);

	const years = $derived(records ? readYears(records) : []);
	const year = $derived(picked ?? years[0] ?? null);
	const base = $derived(records && year !== null ? goodreads.compute(records, year) : null);
	const stats = $derived<GoodreadsStats | null>(base && { ...base, ...art });
	const deck = $derived<Deck<GoodreadsStats> | null>(
		stats && year !== null
			? { slug: 'goodreads', year, stats, cards: goodreads.cards, theme: goodreads.theme }
			: null
	);
	const cards = $derived(deck ? visibleCards(deck.cards, deck.stats) : []);

	// Fetch covers for the year on screen. Already-fetched covers are kept across years.
	$effect(() => {
		if (!base || !goodreads.enrich) return;
		let cancelled = false;
		// Read art untracked: writing it below must not re-run this effect.
		const known = untrack(() => art);
		// Show covers as they arrive, batched so the cards re-render a few times a second at most.
		let pending: typeof art | null = null;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const flush = () => {
			timer = undefined;
			if (pending && !cancelled) art = pending;
			pending = null;
		};
		void goodreads
			.enrich({ ...base, ...known }, (done, total, partial) => {
				if (cancelled) return;
				coverProgress = { done, total };
				pending = { covers: partial.covers, tones: partial.tones };
				timer ??= setTimeout(flush, 400);
			})
			.then((s) => {
				clearTimeout(timer);
				pending = { covers: s.covers, tones: s.tones };
				flush();
			});
		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	});

	async function load(file: File, sample = false) {
		error = '';
		try {
			const parsed = await goodreads.parse(file);
			if (!parsed.some((b) => b.exclusiveShelf === 'read')) {
				throw new Error('No books on your "read" shelf in this file.');
			}
			records = parsed;
			isSample = sample;
			picked = null;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not read that file.';
		}
	}

	async function loadSample() {
		const res = await fetch(sampleUrl);
		await load(new File([await res.blob()], 'goodreads-sample.csv', { type: 'text/csv' }), true);
	}

	function onchange(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (file) void load(file);
	}

	function ondrop(e: DragEvent) {
		e.preventDefault();
		dragging = false;
		const file = e.dataTransfer?.files[0];
		if (file) void load(file);
	}

	function reset() {
		records = null;
		isSample = false;
		coverProgress = null;
	}

	const steps = [signIn, openExport, download, drop];

	$effect(() => {
		if (page.url.searchParams.has('sample') && !records) void loadSample();
	});
</script>

{#snippet signIn()}
	Sign in at
	<a
		class="font-semibold text-white underline underline-offset-4"
		href="https://www.goodreads.com/user/sign_in"
		target="_blank"
		rel="noreferrer"
	>
		goodreads.com
	</a> in your browser.
{/snippet}

{#snippet openExport()}
	Open
	<a
		class="font-semibold text-white underline underline-offset-4"
		href="https://www.goodreads.com/review/import"
		target="_blank"
		rel="noreferrer"
	>
		goodreads.com/review/import
	</a>
	and press <b>Export Library</b> at the top.
{/snippet}

{#snippet download()}
	Wait for the link <b>Your export from …</b> to appear under the button (refresh if it takes a
	while), then tap it to download <code class="text-white">goodreads_library_export.csv</code>.
{/snippet}

{#snippet drop()}
	Come back here and choose that file below. Your cards are ready in seconds.
{/snippet}

<svelte:head>
	<title>Goodreads · Wrapped for anything</title>
	<meta
		name="description"
		content="Your year in books as Instagram Story cards, made from your Goodreads export in your browser."
	/>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 px-5 py-10 sm:px-8">
	<a href={resolve('/')} class="text-sm text-white/50 hover:text-white">← All sources</a>

	<header class="flex flex-col gap-2">
		<h1 class="text-4xl font-bold tracking-tight">Your year in books</h1>
		<p class="text-white/60">From your Goodreads library export, as Instagram Story cards.</p>
	</header>

	{#if !records}
		<section class="flex flex-col gap-4">
			<h2 class="text-lg font-semibold">Get your Goodreads file (about a minute)</h2>
			<ol class="flex flex-col gap-3">
				{#each steps as step, i (i)}
					<li class="flex gap-4">
						<span
							class="grid size-8 flex-none place-items-center rounded-full bg-white/10 text-sm font-bold"
						>
							{i + 1}
						</span>
						<span class="pt-1 text-white/80">{@render step()}</span>
					</li>
				{/each}
			</ol>
			<p class="text-sm text-white/50">
				On a phone, use your browser, not the Goodreads app: the app can't export. If the page has
				no Export button, switch the browser to its desktop site.
			</p>
		</section>

		<section class="flex flex-col gap-4">
			<label
				class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed px-6 py-14 text-center transition-colors {dragging
					? 'border-white bg-white/5'
					: 'border-white/20 hover:border-white/40'}"
				ondragover={(e) => {
					e.preventDefault();
					dragging = true;
				}}
				ondragleave={() => (dragging = false)}
				{ondrop}
			>
				<span class="text-xl font-semibold">Choose your Goodreads CSV</span>
				<span class="text-white/50">or drop it here</span>
				<input type="file" accept={goodreads.accept} class="sr-only" {onchange} />
			</label>

			<p class="text-sm text-white/60">The file never leaves your browser.</p>
			<p class="text-sm text-white/50">
				Covers are looked up on Open Library by ISBN, so Open Library sees which books you read this
				year, but not your ratings, dates or anything else in the file.
			</p>

			<button
				type="button"
				class="self-start rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold hover:bg-white/20"
				onclick={loadSample}
			>
				No export handy? Try a sample library
			</button>

			{#if error}
				<p role="alert" class="rounded-xl bg-red-500/15 px-4 py-3 text-red-200">{error}</p>
			{/if}
		</section>
	{:else if deck && stats}
		<section class="flex flex-col gap-4">
			{#if isSample}
				<p class="rounded-xl bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
					Sample library: real books and covers, made-up ratings and dates.
				</p>
			{/if}

			<div class="flex flex-wrap items-center gap-3">
				<button
					type="button"
					class="rounded-full bg-white px-6 py-3 font-semibold text-black"
					onclick={() => (viewing = 0)}
					disabled={stats.count === 0}
				>
					Open as Stories
				</button>

				{#if years.length > 1}
					<label class="flex items-center gap-2 text-sm text-white/70">
						Year
						<select
							class="rounded-full bg-white/10 px-4 py-2.5 text-white"
							value={year}
							onchange={(e) => (picked = Number(e.currentTarget.value))}
						>
							{#each years as y (y)}<option value={y}>{y}</option>{/each}
						</select>
					</label>
				{/if}

				<button type="button" class="text-sm text-white/50 hover:text-white" onclick={reset}>
					Use another file
				</button>
			</div>

			<ul class="flex flex-col gap-1 text-sm text-white/50">
				<li>{stats.count} books read in {year}, {cards.length} cards.</li>
				{#if stats.skippedNoDate > 0}
					<li>
						{stats.skippedNoDate} read {stats.skippedNoDate === 1 ? 'book has' : 'books have'} no “Date
						read” on Goodreads, so {stats.skippedNoDate === 1 ? "it isn't" : "they aren't"}
						counted in any year.
					</li>
				{/if}
				{#if coverProgress && coverProgress.done < coverProgress.total}
					<li>Fetching covers… {coverProgress.done} of {coverProgress.total}</li>
				{/if}
			</ul>
		</section>

		<ul class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
			{#each cards as card, i (card.id)}
				{@const Card = card.component}
				<li>
					<button
						type="button"
						bind:clientWidth={thumbW}
						class="block w-full overflow-hidden rounded-xl ring-1 ring-white/10 transition hover:ring-white/40"
						onclick={() => (viewing = i)}
						aria-label="Open card {i + 1}: {card.id}"
					>
						<ScaledCard scale={thumbW / 1080}>
							<CardFrame theme={deck.theme} year={deck.year}>
								<Card stats={deck.stats} year={deck.year} />
							</CardFrame>
						</ScaledCard>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</main>

{#if deck && viewing !== null}
	<StoryViewer {deck} start={viewing} onclose={() => (viewing = null)} />
{/if}
