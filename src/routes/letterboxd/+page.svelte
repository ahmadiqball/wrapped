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
	import { letterboxdFrames, soundtrack } from '#lib/site/previews.ts';
	import { visibleCards } from '#lib/core/deck.ts';
	import type { Deck } from '#lib/core/types.ts';
	import { strToU8, zipSync } from 'fflate';
	import letterboxd, {
		readYears,
		type DiaryEntry,
		type LetterboxdStats
	} from '#lib/sources/letterboxd/index.ts';

	// The sample export, zipped up in the browser so it takes the same path as a real one.
	const sampleFiles = import.meta.glob<string>(
		'../../../tests/fixtures/letterboxd-sample/**/*.csv',
		{
			query: '?raw',
			import: 'default'
		}
	);

	let records = $state.raw<DiaryEntry[] | null>(null);
	let isSample = $state(false);
	let error = $state('');
	let picked = $state<number | null>(null);
	/** Posters, their colours and film details, kept across years so switching doesn't refetch. */
	let art = $state.raw<Pick<LetterboxdStats, 'posters' | 'tones' | 'details'>>({
		posters: {},
		tones: {},
		details: {}
	});
	let coverProgress = $state<{ done: number; total: number } | null>(null);
	let viewing = $state<number | null>(null);
	/** Covers or posters for the year on screen are all in (or given up on). */
	let enriched = $state(false);
	/** A file was just chosen: show the loading screen, then open the Stories by themselves. */
	let autoplay = $state(false);
	/** Keeps the loading screen under the Stories while they zoom open, so the grid doesn't flash. */
	let curtain = $state(false);
	const track = soundtrack.letterboxd;
	let thumbW = $state(0);

	const years = $derived(records ? readYears(records) : []);
	const year = $derived(picked ?? years[0] ?? null);
	const base = $derived(records && year !== null ? letterboxd.compute(records, year) : null);
	const stats = $derived<LetterboxdStats | null>(base && { ...base, ...art });
	const deck = $derived<Deck<LetterboxdStats> | null>(
		stats && year !== null
			? {
					slug: 'letterboxd',
					year,
					stats,
					cards: letterboxd.cards.filter((c) => !hidden.includes(c.id)),
					theme: letterboxd.theme
				}
			: null
	);
	/** Cards in the Stories and in Save all. */
	const cards = $derived(deck ? visibleCards(deck.cards, deck.stats) : []);
	/** Every card the data allows, hidden or not, for the grid. */
	const shelf = $derived(stats ? visibleCards(letterboxd.cards, stats) : []);

	/** Cards the person chose to leave out, kept on this device like the wrap itself. */
	let hidden = $state<string[]>([]);
	onMount(() => (hidden = restore<string[]>('letterboxd:hidden') ?? []));
	function toggleCard(id: string) {
		if (!hidden.includes(id) && cards.length <= 1) return; // keep at least one card
		hidden = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
		if (hidden.length) persist('letterboxd:hidden', hidden);
		else forget('letterboxd:hidden');
	}

	// Find posters and details for the year on screen. Ones already found are kept across years.
	$effect(() => {
		if (!base || !letterboxd.enrich) return;
		let cancelled = false;
		// Read art untracked: writing it below must not re-run this effect.
		const known = untrack(() => art);
		enriched = false;
		// Show posters as they arrive, batched so the cards re-render a few times a second at most.
		let pending: typeof art | null = null;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const flush = () => {
			timer = undefined;
			if (pending && !cancelled) art = pending;
			pending = null;
		};
		void letterboxd
			.enrich({ ...base, ...known }, (done, total, partial) => {
				if (cancelled) return;
				coverProgress = { done, total };
				pending = { posters: partial.posters, tones: partial.tones, details: partial.details };
				timer ??= setTimeout(flush, 400);
			})
			.then((s) => {
				clearTimeout(timer);
				pending = { posters: s.posters, tones: s.tones, details: s.details };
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
			const parsed = await letterboxd.parse(file);
			if (!parsed.length) {
				throw new Error(
					'No diary entries in this export, so there are no dates to make a year from.'
				);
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
		const entries = await Promise.all(
			Object.entries(sampleFiles).map(async ([path, read]): Promise<[string, Uint8Array]> => [
				path.split('letterboxd-sample/')[1],
				strToU8(await read())
			])
		);
		const zip = zipSync(Object.fromEntries(entries));
		await load(new File([zip], 'letterboxd-sample.zip', { type: 'application/zip' }), true, play);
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
	// the upload. Pictures go in a second entry; if they don't fit, the film details are kept, the posters are fetched again.
	const SAVED = 'letterboxd';
	interface Saved {
		records: DiaryEntry[];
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
		// The cards only use a poster's average colour, so its blurred copy isn't kept.
		const tones = Object.fromEntries(
			Object.entries(a.tones).map(([k, t]) => [k, { ...t, blur: '' }])
		);
		if (!persist(`${SAVED}:art`, { ...a, tones })) {
			persist(`${SAVED}:art`, { posters: {}, tones: {}, details: a.details });
		}
	}

	const howTo = [signIn, openExport, download, drop];

	$effect(() => {
		if (restored && page.url.searchParams.has('sample') && !records) void loadSample(false);
	});
</script>

{#snippet signIn()}
	Sign in at
	<a class="link" href="https://letterboxd.com/sign-in/" target="_blank" rel="noreferrer">
		letterboxd.com
	</a>
	in your browser.
{/snippet}

{#snippet openExport()}
	Open
	<a class="link" href="https://letterboxd.com/settings/data/" target="_blank" rel="noreferrer">
		letterboxd.com/settings/data
	</a>
	and press <b>Export your data</b>.
{/snippet}

{#snippet download()}
	A ZIP file downloads straight away, named something like
	<code class="font-semibold break-all">letterboxd-yourname-2026-12-31.zip</code>. No need to unzip
	it.
{/snippet}

{#snippet drop()}
	Come back here and choose that ZIP below. Your cards are ready in seconds, and posters fill in as
	they're found.
{/snippet}

<Seo
	title="Letterboxd · Wrapped for anything"
	description="Your year in film as Instagram Story cards, made from your Letterboxd export in your browser."
	image="og/letterboxd.jpg"
	alt="Sample Story cards of a year in film"
/>

<main class="mx-auto flex min-h-dvh max-w-6xl flex-col gap-8 px-5 pt-4 pb-16 sm:px-8">
	<SiteHeader />

	{#if !records}
		<UploadLayout
			title={['Your year in', 'film.']}
			lede="From your Letterboxd export, poster by poster."
			frames={letterboxdFrames}
		>
			{#snippet steps()}
				<h2 class="text-2xl font-bold tracking-tight">Get your Letterboxd file</h2>
				<Steps steps={howTo} />
				<p class="muted text-sm">
					On a phone, use your browser, not the Letterboxd app: the export is on the website. Only
					films logged in your diary count, since that's where the watch dates are.
				</p>
			{/snippet}
			{#snippet action()}
				<DropZone
					label="Choose your Letterboxd ZIP"
					accept={letterboxd.accept}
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
					No export handy? Try a sample diary →
				</button>
				{#if error}
					<p role="alert" class="rounded-2xl bg-coral/15 px-4 py-3 font-medium text-[#8a1f0a]">
						{error}
					</p>
				{/if}
				<p class="muted text-sm">
					Posters and film details come from Wikipedia and Wikidata, looked up by title and release
					year, so they see which films you watched this year, but not your ratings, dates or
					anything else in the file.
				</p>
			{/snippet}
		</UploadLayout>
	{:else if deck && stats}
		<section class="flex flex-col gap-5">
			<h1 class="text-[clamp(2.25rem,7vw,3.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">
				Your {year} in <span class="text-coral">film.</span>
			</h1>
			{#if isSample}
				<p
					class="-rotate-1 self-start rounded-2xl bg-sun px-4 py-3 text-sm font-medium shadow-[3px_3px_0_var(--color-ink)]"
				>
					Sample diary: real films and posters, made-up ratings and dates.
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
					disabled={stats.entries === 0}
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
				<li>
					{stats.films.length} films and {stats.entries} diary entries in {year}, {cards.length} cards.
				</li>
				<li>
					Tap <b>Hide</b> on a card to leave it out of the Stories and Save all.{#if hidden.length}<span
							class="ml-1"
						>
							{hidden.length} hidden.
						</span>{/if}
				</li>
				{#if coverProgress && coverProgress.done < coverProgress.total}
					<li>Finding posters… {coverProgress.done} of {coverProgress.total}</li>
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
		what="posters"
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
