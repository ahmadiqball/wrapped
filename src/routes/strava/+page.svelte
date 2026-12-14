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
	import Stickers from '#lib/site/Stickers.svelte';
	import { stravaFrames, soundtrack } from '#lib/site/previews.ts';
	import { visibleCards } from '#lib/core/deck.ts';
	import type { Deck } from '#lib/core/types.ts';
	import { strToU8, zipSync } from 'fflate';
	import strava, { readYears, type Activity, type StravaStats } from '#lib/sources/strava/index.ts';

	// The sample export, zipped up in the browser so it takes the same path as a real one.
	const sampleFiles = import.meta.glob<string>(
		'../../../tests/fixtures/strava-sample/*.{csv,txt}',
		{
			query: '?raw',
			import: 'default'
		}
	);

	let records = $state.raw<Activity[] | null>(null);
	let isSample = $state(false);
	let error = $state('');
	let picked = $state<number | null>(null);
	/** Place names and map pictures per year, so switching back and forth doesn't redraw them. */
	type Art = Pick<StravaStats, 'places' | 'maps'>;
	let art = $state.raw<Record<number, Art>>({});
	/** The person's choice; off means no request leaves the browser at all. */
	let realMaps = $state(true);
	let coverProgress = $state<{ done: number; total: number } | null>(null);
	let viewing = $state<number | null>(null);
	/** Maps for the year on screen are all in (or given up on). */
	let enriched = $state(false);
	/** A file was just chosen: show the loading screen, then open the Stories by themselves. */
	let autoplay = $state(false);
	/** Keeps the loading screen under the Stories while they zoom open, so the grid doesn't flash. */
	let curtain = $state(false);
	const track = soundtrack.strava;
	let thumbW = $state(0);

	const years = $derived(records ? readYears(records) : []);
	const year = $derived(picked ?? years[0] ?? null);
	const base = $derived(records && year !== null ? strava.compute(records, year) : null);
	const stats = $derived<StravaStats | null>(base && { ...base, ...art[base.year] });
	const deck = $derived<Deck<StravaStats> | null>(
		stats && year !== null
			? {
					slug: 'strava',
					year,
					stats,
					cards: strava.cards.filter((c) => !hidden.includes(c.id)),
					theme: strava.theme
				}
			: null
	);
	/** Cards in the Stories and in Save all. */
	const cards = $derived(deck ? visibleCards(deck.cards, deck.stats) : []);
	/** Every card the data allows, hidden or not, for the grid. */
	const shelf = $derived(stats ? visibleCards(strava.cards, stats) : []);

	/** Cards the person chose to leave out, kept on this device like the wrap itself. */
	let hidden = $state<string[]>([]);
	onMount(() => (hidden = restore<string[]>('strava:hidden') ?? []));
	function toggleCard(id: string) {
		if (!hidden.includes(id) && cards.length <= 1) return; // keep at least one card
		hidden = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
		if (hidden.length) persist('strava:hidden', hidden);
		else forget('strava:hidden');
	}

	// Draw the maps for the year on screen, unless that's done already or turned off.
	$effect(() => {
		if (!base || !restored) return;
		// Read art untracked: writing it below must not re-run this effect.
		const known = untrack(() => art[base.year]);
		if (known || !realMaps || !strava.enrich) {
			enriched = true;
			return;
		}
		let cancelled = false;
		enriched = false;
		const keep = (s: StravaStats) => {
			art = { ...art, [base.year]: { places: s.places, maps: s.maps } };
		};
		void strava
			.enrich(base, (done, total) => {
				if (cancelled) return;
				coverProgress = { done, total };
			})
			.then((s) => {
				if (cancelled) return;
				keep(s);
				saveArt();
			})
			.catch((err: unknown) => console.warn('[maps]', err))
			.finally(() => {
				if (!cancelled) enriched = true;
			});
		return () => {
			cancelled = true;
		};
	});

	async function load(file: File, sample = false, play = true) {
		error = '';
		try {
			const parsed = await strava.parse(file);
			if (!parsed.length) {
				throw new Error('No activities in this export, so there is nothing to make a year from.');
			}
			records = parsed;
			autoplay = play;
			isSample = sample;
			picked = null;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not read that file.';
		}
	}

	/**
	 * Real exports are in UTC and shown in your time zone. The sample's times are meant as they
	 * read, wherever you are, so shift them the other way first.
	 */
	const readsHere = (csv: string) =>
		csv.replace(/"([A-Z][a-z]{2} \d+, \d{4}, [\d:]+ [AP]M)"/g, (_, date: string) => {
			const utc = new Date(date).toLocaleString('en-US', {
				timeZone: 'UTC',
				dateStyle: 'medium',
				timeStyle: 'medium'
			});
			return `"${utc}"`;
		});

	async function loadSample(play = true) {
		const read = async (name: string) =>
			(await Object.entries(sampleFiles).find(([path]) => path.endsWith(name))?.[1]()) ?? '';
		const files: Record<string, Uint8Array> = {
			'activities.csv': strToU8(
				readsHere(await read('activities.csv')).replaceAll('.gpx.gz', '.gpx')
			)
		};
		// One line per route: id, then latitude,longitude pairs.
		for (const row of (await read('routes.txt')).split('\n').filter(Boolean)) {
			const [id, ...corners] = row.split(' ');
			const at = corners.map((p) => p.split(',').map(Number));
			// Only corners are stored; a real recording has points all along the way.
			const track = at.flatMap(([lat, lon], i) => {
				const [toLat, toLon] = at[i + 1] ?? [lat, lon];
				const steps = Math.ceil((Math.hypot(toLat - lat, toLon - lon) * 111_195) / 100) || 1;
				return Array.from({ length: steps }, (_, k) => {
					const part = k / steps;
					return `<trkpt lat="${lat + (toLat - lat) * part}" lon="${lon + (toLon - lon) * part}"></trkpt>`;
				});
			});
			files[`activities/${id}.gpx`] = strToU8(
				`<gpx><trk><trkseg>${track.join('')}</trkseg></trk></gpx>`
			);
		}
		const zip = zipSync(files, { level: 1 });
		await load(new File([zip], 'strava-sample.zip', { type: 'application/zip' }), true, play);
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
		art = {};
		isSample = false;
		coverProgress = null;
	}

	// Keep what's loaded on this device for a week (localStorage), so a reload doesn't send you
	// back to the upload. Maps go in a second entry; if they don't fit, they're drawn again.
	const SAVED = 'strava';
	interface Saved {
		records: Activity[];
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
		realMaps = restore<boolean>(`${SAVED}:maps`) ?? true;
		restored = true;
	});

	$effect(() => {
		if (restored && records) persist(SAVED, { records, isSample, picked } satisfies Saved);
	});

	function saveArt() {
		// Pictures are big, so only the year on screen; if it doesn't fit it's drawn again.
		if (year !== null && art[year]) persist(`${SAVED}:art`, { [year]: art[year] });
	}

	function chooseMaps(on: boolean) {
		realMaps = on;
		if (on) forget(`${SAVED}:maps`);
		else persist(`${SAVED}:maps`, false);
	}

	const howTo = [openAccount, request, download, drop];

	$effect(() => {
		if (restored && page.url.searchParams.has('sample') && !records) void loadSample(false);
	});
</script>

{#snippet openAccount()}
	Sign in at
	<a class="link" href="https://www.strava.com/settings/profile" target="_blank" rel="noreferrer">
		strava.com
	</a>
	and open <b>Settings</b>, <b>My Account</b>, then <b>Get Started</b> under "Download or Delete Your
	Account".
{/snippet}

{#snippet request()}
	Under step 2, "Download Request", press <b>Request Your Archive</b>. Don't go on to step 3: that
	one deletes your account.
{/snippet}

{#snippet download()}
	Strava emails you a link, usually within a few hours. Open it and save the ZIP. No need to unzip
	it.
{/snippet}

{#snippet drop()}
	Come back here and choose that ZIP below. Drawing the maps takes up to a minute.
{/snippet}

<Seo
	title="Strava · Wrapped for anything"
	description="Your year in sport as Instagram Story cards, with your routes on real 3D maps, made from your Strava export in your browser."
	image="og/strava.jpg"
	alt="Sample Story cards of a year in sport, with routes on 3D maps"
/>

<main class="mx-auto flex min-h-dvh max-w-6xl flex-col gap-8 px-5 pt-4 pb-16 sm:px-8">
	<SiteHeader />

	{#if !records}
		<UploadLayout
			title={['Your year in', 'sport.']}
			lede="From your Strava export, with your routes on real 3D maps."
			frames={stravaFrames}
		>
			{#snippet steps()}
				<h2 class="text-2xl font-bold tracking-tight">Get your Strava file</h2>
				<Steps steps={howTo} />
				<p class="muted text-sm">
					Any sport works. Runs, rides and hikes recorded with GPS get maps; the rest counts in the
					numbers.
				</p>
			{/snippet}
			{#snippet action()}
				<DropZone
					label="Choose your Strava ZIP"
					accept={strava.accept}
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
					No export handy? Try a sample year →
				</button>
				{#if error}
					<p role="alert" class="rounded-2xl bg-coral/15 px-4 py-3 font-medium text-[#8a1f0a]">
						{error}
					</p>
				{/if}
				<label class="flex items-start gap-3">
					<input
						type="checkbox"
						class="mt-1 size-5 flex-none accent-[var(--color-coral)]"
						checked={realMaps}
						onchange={(e) => chooseMaps(e.currentTarget.checked)}
					/>
					<span>
						<b>Use real maps</b>
						<span class="muted block text-sm">
							Map pictures come from OpenFreeMap and terrain from a public Amazon store, so they can
							see which areas your routes are in, but never your routes or anything else in the
							file. Turned off, nothing is fetched and routes are drawn as plain lines.
						</span>
					</span>
				</label>
				<p class="muted text-sm">
					The first and last 200 to 400 m of every mapped route are cut off, to keep your front door
					out of it. The city cards still show the area you train in, so look before you post.
				</p>
			{/snippet}
		</UploadLayout>
	{:else if deck && stats}
		<section class="flex flex-col gap-5">
			<h1 class="text-[clamp(2.25rem,7vw,3.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">
				Your {year} in <span class="text-coral">sport.</span>
			</h1>
			{#if isSample}
				<p
					class="-rotate-1 self-start rounded-2xl bg-sun px-4 py-3 text-sm font-medium shadow-[3px_3px_0_var(--color-ink)]"
				>
					Sample year: real maps of Barcelona, made-up activities.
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
				<li>
					{stats.count} activities in {year}, {cards.length} cards.
				</li>
				<li>
					Tap <b>Hide</b> on a card to leave it out of the Stories and Save all.{#if hidden.length}<span
							class="ml-1"
						>
							{hidden.length} hidden.
						</span>{/if}
				</li>
				{#if coverProgress && coverProgress.done < coverProgress.total}
					<li>Drawing maps… {coverProgress.done} of {coverProgress.total}</li>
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

		<Stickers stickers={strava.stickers ?? []} {stats} slug="strava-{year}" />

		<p class="muted text-sm">
			Maps: <a class="link" href="https://openfreemap.org" target="_blank" rel="noreferrer">
				OpenFreeMap
			</a>
			©
			<a class="link" href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">
				OpenMapTiles
			</a>, data from
			<a
				class="link"
				href="https://www.openstreetmap.org/copyright"
				target="_blank"
				rel="noreferrer"
			>
				OpenStreetMap
			</a>. Terrain:
			<a
				class="link"
				href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md"
				target="_blank"
				rel="noreferrer"
			>
				Mapzen terrain tiles and their sources
			</a>. Not made by or connected to Strava.
		</p>
	{/if}
</main>

{#if autoplay || curtain}
	<Preparing
		doing="Drawing"
		what="maps"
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
