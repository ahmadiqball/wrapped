<script lang="ts">
	import Seo from '#lib/site/Seo.svelte';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { forget, persist, restore } from '#lib/core/session.ts';
	import { countPerson } from '#lib/core/count.ts';
	import StoryViewer from '#lib/core/StoryViewer.svelte';
	import DeckGrid from '#lib/site/DeckGrid.svelte';
	import DropZone from '#lib/site/DropZone.svelte';
	import SiteHeader from '#lib/site/SiteHeader.svelte';
	import Steps from '#lib/site/Steps.svelte';
	import UploadLayout from '#lib/site/UploadLayout.svelte';
	import Preparing from '#lib/site/Preparing.svelte';
	import * as music from '#lib/core/music.ts';
	import { stravaFrames, stravaShowcase, soundtrack } from '#lib/site/previews.ts';
	import SampleRow from '#lib/site/SampleRow.svelte';
	import { visibleCards } from '#lib/core/deck.ts';
	import type { Deck } from '#lib/core/types.ts';
	import { strToU8, zipSync } from 'fflate';
	import strava, { readYears, type Activity, type StravaStats } from '#lib/sources/strava/index.ts';
	import { parseActivities } from '#lib/sources/strava/parse.ts';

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
	/** The person's choice; off means nothing about where they train leaves the browser. */
	let realMaps = $state(true);
	let coverProgress = $state<{ done: number; total: number } | null>(null);
	let viewing = $state<number | null>(null);
	/** Maps for the year on screen are all in (or given up on). */
	let enriched = $state(false);
	/** A file was just chosen: show the loading screen, then open the Stories by themselves. */
	let autoplay = $state(false);
	/** The sample card tapped to start the Stories from, if any. */
	let startAt: string | null = null;
	/** Keeps the loading screen under the Stories while they zoom open, so the grid doesn't flash. */
	let curtain = $state(false);
	const track = soundtrack.strava;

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
					cards: strava.cards,
					stickers: strava.stickers,
					theme: strava.theme
				}
			: null
	);
	/** Cards in the Stories and in Save all. */
	const cards = $derived(deck ? visibleCards(deck.cards, deck.stats) : []);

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
			if (!sample) countPerson('strava');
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
		const csv = await read('activities.csv');
		const files: Record<string, Uint8Array> = {
			'activities.csv': strToU8(readsHere(csv).replaceAll('.gpx.gz', '.gpx'))
		};
		const climbs = new Map(parseActivities(csv).map((a) => [a.id, a.climb]));
		// One line per route: id, then latitude,longitude pairs.
		for (const row of (await read('routes.txt')).split('\n').filter(Boolean)) {
			const [id, ...corners] = row.split(' ');
			const at = corners.map((p) => p.split(',').map(Number));
			// Only corners are stored; a real recording has points all along the way.
			// Made-up hills that add up to about the climb in the list.
			const climb = climbs.get(id) ?? 0;
			const height = (part: number) =>
				60 + climb * (0.3 * (1 - Math.cos(part * 6.28)) + 0.1 * Math.sin(part * 23) ** 2);
			const track = at.flatMap(([lat, lon], i) => {
				const [toLat, toLon] = at[i + 1] ?? [lat, lon];
				const steps = Math.ceil((Math.hypot(toLat - lat, toLon - lon) * 111_195) / 100) || 1;
				return Array.from({ length: steps }, (_, k) => {
					const part = k / steps;
					return `<trkpt lat="${lat + (toLat - lat) * part}" lon="${lon + (toLon - lon) * part}"><ele>${height((i + part) / at.length)}</ele></trkpt>`;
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
			viewing = Math.max(0, startAt ? cards.findIndex((c) => c.id === startAt) : 0);
			startAt = null;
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
	/** Goes up when reading an export starts to keep more. */
	const VERSION = 2;
	interface Saved {
		version: number;
		records: Activity[];
		isSample: boolean;
		picked: number | null;
	}
	let restored = $state(false);
	/** Reopening saved data: the loading screen stays until its pictures are ready. */
	let resuming = $state(true);

	onMount(() => {
		const saved = restore<Saved>(SAVED);
		// An older wrap lacks what newer cards show, and only the file has it.
		if (saved?.records.length && saved.version === VERSION) {
			records = saved.records;
			isSample = saved.isSample;
			picked = saved.picked;
			const savedArt = restore<typeof art>(`${SAVED}:art`);
			if (savedArt) art = savedArt;
		}
		realMaps = restore<boolean>(`${SAVED}:maps`) ?? true;
		resuming = records !== null;
		restored = true;
	});

	$effect(() => {
		if (restored && records)
			persist(SAVED, { version: VERSION, records, isSample, picked } satisfies Saved);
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

	$effect(() => {
		if (!resuming || !restored) return;
		if (enriched) {
			void document.fonts.ready.then(() => (resuming = false));
			return;
		}
		// Pictures that never arrive mustn't keep the page hidden; the cards fill in as they do.
		const giveUp = setTimeout(() => (resuming = false), 45_000);
		return () => clearTimeout(giveUp);
	});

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
	Come back here and choose that ZIP above. Drawing the maps takes up to a minute.
{/snippet}

<Seo
	title="Strava · Wrapped for anything"
	description="Your year on Strava as Instagram Story cards, with your routes on real 3D maps, made from your export in your browser."
	image="og/strava.jpg"
	alt="Sample Story cards of a year on Strava, with routes on 3D maps"
/>

<main class="mx-auto flex min-h-dvh max-w-6xl flex-col gap-8 px-5 pt-4 pb-16 sm:px-8">
	<SiteHeader />

	{#if !records}
		<UploadLayout
			title={['Your year on', 'Strava.']}
			lede="From your Strava export, with your routes on real 3D maps."
			frames={stravaFrames}
		>
			{#snippet samples()}
				<SampleRow
					frames={stravaShowcase}
					onopen={(id: string) => {
						primeMusic();
						startAt = id;
						void loadSample();
					}}
				/>
				<button
					type="button"
					class="btn self-start"
					onclick={() => {
						primeMusic();
						void loadSample();
					}}
				>
					<span aria-hidden="true">▶</span> Play the sample year
				</button>
				<p class="muted -mt-1 text-sm">
					Real maps of Barcelona, made-up runs. Yours uses your own.
				</p>
			{/snippet}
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
				Your {year} on <span class="text-coral">Strava.</span>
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
				{#if coverProgress && coverProgress.done < coverProgress.total}
					<li>Drawing maps… {coverProgress.done} of {coverProgress.total}</li>
				{/if}
			</ul>
		</section>

		<DeckGrid
			{deck}
			{cards}
			onopen={(i: number) => {
				primeMusic();
				viewing = i;
			}}
		/>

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

{#if autoplay || curtain || resuming}
	<Preparing
		boot={!restored}
		title={!restored
			? 'Loading…'
			: resuming && !autoplay
				? 'Loading your previous data…'
				: undefined}
		idle={!restored
			? 'Looking for your saved wrap'
			: resuming && !autoplay
				? 'Getting it ready'
				: undefined}
		doing="Drawing"
		what="maps"
		progress={coverProgress}
	/>
{/if}

{#if deck && viewing !== null}
	<StoryViewer {deck} start={viewing} music={track} onclose={() => (viewing = null)} />
{/if}
