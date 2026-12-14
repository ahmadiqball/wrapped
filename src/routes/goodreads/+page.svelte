<script lang="ts">
	import Seo from '#lib/site/Seo.svelte';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { forget, persist, restore } from '#lib/core/session.ts';
	import CardFrame from '#lib/core/CardFrame.svelte';
	import ScaledCard from '#lib/core/ScaledCard.svelte';
	import StoryViewer from '#lib/core/StoryViewer.svelte';
	import DropZone from '#lib/site/DropZone.svelte';
	import SiteHeader from '#lib/site/SiteHeader.svelte';
	import Steps from '#lib/site/Steps.svelte';
	import UploadLayout from '#lib/site/UploadLayout.svelte';
	import Preparing from '#lib/site/Preparing.svelte';
	import * as music from '#lib/core/music.ts';
	import { goodreadsFrames, soundtrack } from '#lib/site/previews.ts';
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
	let picked = $state<number | null>(null);
	/** Covers and their colours, kept across years so switching year doesn't refetch. */
	let art = $state.raw<Pick<GoodreadsStats, 'covers' | 'tones'>>({ covers: {}, tones: {} });
	let coverProgress = $state<{ done: number; total: number } | null>(null);
	let viewing = $state<number | null>(null);
	/** Covers or posters for the year on screen are all in (or given up on). */
	let enriched = $state(false);
	/** A file was just chosen: show the loading screen, then open the Stories by themselves. */
	let autoplay = $state(false);
	/** Keeps the loading screen under the Stories while they zoom open, so the grid doesn't flash. */
	let curtain = $state(false);
	const track = soundtrack.goodreads;
	let thumbW = $state(0);

	const years = $derived(records ? readYears(records) : []);
	const year = $derived(picked ?? years[0] ?? null);
	const base = $derived(records && year !== null ? goodreads.compute(records, year) : null);
	const stats = $derived<GoodreadsStats | null>(base && { ...base, ...art });
	const deck = $derived<Deck<GoodreadsStats> | null>(
		stats && year !== null
			? {
					slug: 'goodreads',
					year,
					stats,
					cards: goodreads.cards.filter((c) => !hidden.includes(c.id)),
					theme: goodreads.theme
				}
			: null
	);
	/** Cards in the Stories and in Save all. */
	const cards = $derived(deck ? visibleCards(deck.cards, deck.stats) : []);
	/** Every card the data allows, hidden or not, for the grid. */
	const shelf = $derived(stats ? visibleCards(goodreads.cards, stats) : []);

	/** Cards the person chose to leave out, kept on this device like the wrap itself. */
	let hidden = $state<string[]>([]);
	onMount(() => (hidden = restore<string[]>('goodreads:hidden') ?? []));
	function toggleCard(id: string) {
		if (!hidden.includes(id) && cards.length <= 1) return; // keep at least one card
		hidden = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
		if (hidden.length) persist('goodreads:hidden', hidden);
		else forget('goodreads:hidden');
	}

	// Fetch covers for the year on screen. Already-fetched covers are kept across years.
	$effect(() => {
		if (!base || !goodreads.enrich) return;
		let cancelled = false;
		// Read art untracked: writing it below must not re-run this effect.
		const known = untrack(() => art);
		enriched = false;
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
				saveArt(art);
				if (!cancelled) enriched = true;
			});
		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	});

	async function load(file: File, sample = false, play = true) {
		error = '';
		try {
			const parsed = await goodreads.parse(file);
			if (!parsed.some((b) => b.exclusiveShelf === 'read')) {
				throw new Error('No books on your "read" shelf in this file.');
			}
			records = parsed;
			autoplay = play;
			isSample = sample;
			picked = null;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not read that file.';
		}
	}

	async function loadSample(play = true) {
		const res = await fetch(sampleUrl);
		await load(
			new File([await res.blob()], 'goodreads-sample.csv', { type: 'text/csv' }),
			true,
			play
		);
	}

	$effect(() => {
		if (!autoplay || !enriched || !deck) return;
		void document.fonts.ready.then(() => {
			if (!autoplay) return;
			autoplay = false;
			curtain = true;
			viewing = 0;
			setTimeout(() => (curtain = false), 800);
		});
	});

	/** Taps that will lead to the Stories also unlock sound for them (see music.ts). */
	function primeMusic() {
		if (track) music.prime(track);
	}

	function reset() {
		forget(SAVED, `${SAVED}:art`);
		autoplay = false;
		records = null;
		isSample = false;
		coverProgress = null;
	}

	// Keep what's loaded on this device for a week (localStorage), so a reload doesn't send you back to
	// the upload. Pictures go in a second entry; if they don't fit, the covers are fetched again.
	const SAVED = 'goodreads';
	interface Saved {
		records: GoodreadsBook[];
		isSample: boolean;
		picked: number | null;
	}
	let restored = $state(false);

	onMount(() => {
		const saved = restore<Saved>(SAVED);
		if (saved?.records.length) {
			records = saved.records;
			isSample = saved.isSample;
			picked = saved.picked;
			const savedArt = restore<typeof art>(`${SAVED}:art`);
			if (savedArt) art = savedArt;
		}
		restored = true;
	});

	$effect(() => {
		if (restored && records) persist(SAVED, { records, isSample, picked } satisfies Saved);
	});

	function saveArt(a: typeof art) {
		if (!persist(`${SAVED}:art`, a)) persist(`${SAVED}:art`, { covers: {}, tones: {} });
	}

	const howTo = [signIn, openExport, download, drop];

	$effect(() => {
		if (restored && page.url.searchParams.has('sample') && !records) void loadSample(false);
	});
</script>

{#snippet signIn()}
	Sign in at
	<a class="link" href="https://www.goodreads.com/user/sign_in" target="_blank" rel="noreferrer">
		goodreads.com
	</a> in your browser.
{/snippet}

{#snippet openExport()}
	Open
	<a class="link" href="https://www.goodreads.com/review/import" target="_blank" rel="noreferrer">
		goodreads.com/review/import
	</a>
	and press <b>Export Library</b> at the top.
{/snippet}

{#snippet download()}
	Wait for the link <b>Your export from …</b> to appear under the button (refresh if it takes a
	while), then tap it to download
	<code class="font-semibold break-all">goodreads_library_export.csv</code>.
{/snippet}

{#snippet drop()}
	Come back here and choose that file below. Your cards are ready in seconds.
{/snippet}

<Seo
	title="Goodreads · Wrapped for anything"
	description="Your year in books as Instagram Story cards, made from your Goodreads export in your browser."
	image="og/goodreads.jpg"
	alt="Sample Story cards of a year in books"
/>

<main class="mx-auto flex min-h-dvh max-w-6xl flex-col gap-8 px-5 pt-4 pb-16 sm:px-8">
	<SiteHeader />

	{#if !records}
		<UploadLayout
			title={['Your year in', 'books.']}
			lede="From your Goodreads library export, in the colours of your covers."
			frames={goodreadsFrames}
		>
			{#snippet steps()}
				<h2 class="text-2xl font-bold tracking-tight">Get your Goodreads file</h2>
				<Steps steps={howTo} />
				<p class="muted text-sm">
					On a phone, use your browser, not the Goodreads app: the app can't export. If the page has
					no Export button, switch the browser to its desktop site.
				</p>
			{/snippet}
			{#snippet action()}
				<DropZone
					label="Choose your Goodreads CSV"
					accept={goodreads.accept}
					onpick={primeMusic}
					onfile={(f: File) => void load(f)}
				/>
				<button
					type="button"
					class="btn-ghost self-start"
					onclick={() => {
						primeMusic();
						void loadSample();
					}}
				>
					No export handy? Try a sample library →
				</button>
				{#if error}
					<p role="alert" class="rounded-2xl bg-coral/15 px-4 py-3 font-medium text-[#8a1f0a]">
						{error}
					</p>
				{/if}
				<p class="muted text-sm">
					Covers are looked up on Open Library by ISBN, so Open Library sees which books you read
					this year, but not your ratings, dates or anything else in the file.
				</p>
			{/snippet}
		</UploadLayout>
	{:else if deck && stats}
		<section class="flex flex-col gap-5">
			<h1 class="text-[clamp(2.25rem,7vw,3.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">
				Your {year} in <span class="text-coral">books.</span>
			</h1>
			{#if isSample}
				<p
					class="-rotate-1 self-start rounded-2xl bg-sun px-4 py-3 text-sm font-medium shadow-[3px_3px_0_var(--color-ink)]"
				>
					Sample library: real books and covers, made-up ratings and dates.
				</p>
			{/if}

			<div class="flex flex-wrap items-center gap-3">
				<button
					type="button"
					class="btn"
					onclick={() => {
						primeMusic();
						viewing = 0;
					}}
					disabled={stats.count === 0}
				>
					<span aria-hidden="true">▶</span> Open as Stories
				</button>

				{#if years.length > 1}
					<label class="flex items-center gap-2 font-semibold">
						Year
						<select
							class="min-h-11 rounded-full bg-white px-4 font-bold shadow-[inset_0_0_0_2px_var(--color-ink)]"
							value={year}
							onchange={(e) => (picked = Number(e.currentTarget.value))}
						>
							{#each years as y (y)}<option value={y}>{y}</option>{/each}
						</select>
					</label>
				{/if}

				<button type="button" class="link min-h-11 px-2 text-sm" onclick={reset}>
					Use another file
				</button>
			</div>

			<ul class="muted flex flex-col gap-1 text-sm">
				<li>Kept on this device for a week, then cleared. Using another file clears it now.</li>
				<li>{stats.count} books read in {year}, {cards.length} cards.</li>
				<li>
					Tap <b>Hide</b> on a card to leave it out of the Stories and Save all.{#if hidden.length}<span
							class="ml-1"
						>
							{hidden.length} hidden.
						</span>{/if}
				</li>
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

		<ul class="deck grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
			{#each shelf as card, i (card.id)}
				{@const Card = card.component}
				{@const off = hidden.includes(card.id)}
				<li class="relative" class:off>
					<button
						type="button"
						bind:clientWidth={thumbW}
						class="thumb block w-full overflow-hidden rounded-2xl"
						onclick={() => {
							if (off) return toggleCard(card.id);
							primeMusic();
							viewing = cards.findIndex((c) => c.id === card.id);
						}}
						aria-label={off
							? `Show card ${i + 1} again: ${card.id}`
							: `Open card ${i + 1}: ${card.id}`}
					>
						<ScaledCard scale={thumbW / 1080}>
							<CardFrame theme={deck.theme} year={deck.year}>
								<Card stats={deck.stats} year={deck.year} />
							</CardFrame>
						</ScaledCard>
					</button>
					<button
						type="button"
						class="hide"
						aria-pressed={off}
						disabled={!off && cards.length <= 1}
						onclick={() => toggleCard(card.id)}
					>
						{off ? 'Show' : 'Hide'}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</main>

{#if autoplay || curtain}
	<Preparing
		what="covers"
		progress={coverProgress}
		onskip={() => {
			autoplay = false;
			if (deck) viewing = 0;
		}}
	/>
{/if}

{#if deck && viewing !== null}
	<StoryViewer {deck} start={viewing} music={track} onclose={() => (viewing = null)} />
{/if}

<style>
	/* Cards lie a little crooked on the table and straighten when you point at one. */
	.thumb {
		box-shadow: 0 14px 30px rgb(80 30 0 / 0.22);
		transition:
			transform 0.2s,
			box-shadow 0.2s;
	}
	.deck li:nth-child(odd) .thumb {
		transform: rotate(-1.5deg);
	}
	.deck li:nth-child(even) .thumb {
		transform: rotate(1.5deg);
	}
	.deck li .thumb:hover {
		transform: translateY(-6px) rotate(0deg);
		box-shadow: 0 22px 40px rgb(80 30 0 / 0.3);
	}
	/* Hide/Show pill on each card; a hidden card stays in the grid, faded, to bring back. */
	.hide {
		position: absolute;
		top: 10px;
		right: 10px;
		padding: 6px 14px;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: #fff;
		color: var(--color-ink);
		font-size: 0.8rem;
		font-weight: 700;
		box-shadow: 0 2px 0 var(--color-ink);
	}
	.hide:hover {
		background: var(--color-sun);
	}
	.hide:disabled {
		display: none;
	}
	.off .thumb {
		opacity: 0.35;
		filter: grayscale(1);
	}
	.off .hide {
		background: var(--color-sun);
	}
	@media (prefers-reduced-motion: reduce) {
		.thumb {
			transition: none;
		}
	}
</style>
