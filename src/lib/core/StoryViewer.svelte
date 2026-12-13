<!--
	Full-screen deck viewer that behaves like Stories: progress bars, tap right/left to
	move, hold to pause, swipe down (or Esc) to close. Entrance animations happen here only.
-->
<script lang="ts" generics="Stats">
	import CardFrame from './CardFrame.svelte';
	import ScaledCard from './ScaledCard.svelte';
	import { fitScale } from './canvas';
	import { cardFileName, visibleCards } from './deck';
	import { devTools } from './dev.svelte';
	import { createPngCache } from './export';
	import { canRecordVideo, createVideoCache } from './video';
	import { canShareFiles, shareOrDownload, shareOrDownloadAll } from './share';
	import * as music from './music';
	import type { Deck } from './types';

	interface Props {
		deck: Deck<Stats>;
		onclose: () => void;
		/** Seconds each card stays up before auto-advancing. */
		duration?: number;
		/** Card to open on. */
		start?: number;
		/** Soundtrack, looped while the viewer is open. */
		music?: string;
	}

	let { deck, onclose, duration = 6, start = 0, music: track }: Props = $props();

	const cards = $derived(visibleCards(deck.cards, deck.stats));
	const pngs = $derived(createPngCache(deck));
	// Cards are saved as moving MP4s where the browser can encode video, else as PNGs.
	// Closing the viewer stops any video still being made.
	const stopper = new AbortController();
	const videos = $derived(createVideoCache(deck, stopper.signal));
	let video = $state<boolean | null>(null);
	$effect(() => {
		void canRecordVideo().then((ok) => {
			video = ok;
			shareable = canShareFiles(ok ? 'video/mp4' : 'image/png');
		});
		return () => stopper.abort();
	});

	// The viewer opens on `start`; later changes to the prop are not meant to move it.
	// svelte-ignore state_referenced_locally
	let index = $state(start);
	let held = $state(false);
	let busy = $state<'share' | 'all' | null>(null);
	let status = $state('');
	let shareable = $state(false);

	let viewportW = $state(0);
	let viewportH = $state(0);
	const ACTIONS_H = 76;
	const scale = $derived(fitScale(viewportW, viewportH - ACTIONS_H));

	const card = $derived(cards[index]);
	const Card = $derived(card.component);

	// Pointer gesture state; not reactive on purpose.
	let touch: { x: number; y: number; t: number } | null = null;
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let dragY = $state(0);

	// Soundtrack: starts with the viewer, stops when it closes. If the browser won't start
	// sound without a tap, a "Tap for sound" button shows instead.
	let muted = $state(false);
	let blocked = $state(false);
	$effect(() => {
		if (!track) return;
		const src = track;
		void music.play(src).then((ok) => (blocked = !ok));
		return () => music.stop();
	});

	function toggleSound() {
		if (blocked && track) {
			void music.play(track).then((ok) => (blocked = !ok));
			muted = false;
		} else muted = !muted;
		music.setMuted(muted);
	}

	$effect(() => {
		const { overflow } = document.body.style;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = overflow;
		};
	});

	// Render the PNG for the card on screen ahead of time, so a Share tap can hand it to
	// navigator.share immediately, while the tap still counts as a user gesture.
	// (Only for PNGs: a video takes too long to make for every card someone flicks past.)
	$effect(() => {
		if (video !== false) return;
		pngs.get(card).catch((err: unknown) => console.error('[export]', err));
	});

	function go(to: number) {
		index = Math.max(0, Math.min(cards.length - 1, to));
		status = '';
	}

	const next = () => go(index + 1);
	const prev = () => go(index - 1);

	function onpointerdown(e: PointerEvent) {
		if (e.button !== 0) return;
		touch = { x: e.clientX, y: e.clientY, t: e.timeStamp };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		holdTimer = setTimeout(() => (held = true), 180);
	}

	function onpointermove(e: PointerEvent) {
		if (!touch) return;
		dragY = Math.max(0, e.clientY - touch.y);
	}

	function onpointerup(e: PointerEvent) {
		clearTimeout(holdTimer);
		const s = touch;
		touch = null;
		held = false;
		const dy = dragY;
		dragY = 0;
		if (!s) return;

		const dx = e.clientX - s.x;
		if (dy > 110 && dy > Math.abs(dx)) return onclose();

		const tap = e.timeStamp - s.t < 250 && Math.abs(dx) < 12 && dy < 12;
		if (!tap) return;
		const target = e.currentTarget as HTMLElement;
		const x = e.clientX - target.getBoundingClientRect().left;
		if (x < target.clientWidth / 3) prev();
		else next();
	}

	function onpointercancel() {
		clearTimeout(holdTimer);
		touch = null;
		held = false;
		dragY = 0;
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose();
		else if (e.key === 'ArrowRight' || e.key === ' ') next();
		else if (e.key === 'ArrowLeft') prev();
		else if (e.key === 'z' && devTools.enabled) devTools.safeZones = !devTools.safeZones;
		else return;
		e.preventDefault();
	}

	const percent = (done: number, total: number) => Math.round((done / total) * 100);

	async function share() {
		busy = 'share';
		status = '';
		try {
			const moving = video === true;
			const blob = moving
				? (videos.peek(card) ??
					(await videos.get(card, (d, t) => (status = `Making the video… ${percent(d, t)}%`))))
				: (pngs.peek(card) ?? (await pngs.get(card)));
			const result = await shareOrDownload(
				blob,
				cardFileName(deck.slug, deck.year, index, card.id, moving ? 'mp4' : 'png')
			);
			status = '';
			if (result === 'needs-tap') status = `${moving ? 'Video' : 'Card'} ready. Tap Share again.`;
			if (result === 'downloaded') status = 'Saved.';
		} catch (err) {
			if (err instanceof DOMException && err.name === 'AbortError') return;
			console.error(err);
			status = video
				? 'Could not make the video. Try again?'
				: 'Could not make the image. Try again?';
		} finally {
			busy = null;
		}
	}

	async function saveAll() {
		busy = 'all';
		try {
			const moving = video === true;
			// Counted once: the deck can gain a card mid-way if film details arrive late.
			const all = [...cards];
			const files: { blob: Blob; filename: string }[] = [];
			for (const [i, c] of all.entries()) {
				const blob = moving
					? (videos.peek(c) ??
						(await videos.get(c, (d, t) => {
							status = `Making videos: ${i + 1} of ${all.length}, ${percent(d, t)}%`;
						})))
					: (pngs.peek(c) ?? (await pngs.get(c)));
				if (!moving) status = `Rendering ${i + 1} of ${all.length}…`;
				files.push({
					blob,
					filename: cardFileName(deck.slug, deck.year, i, c.id, moving ? 'mp4' : 'png')
				});
			}
			const result = await shareOrDownloadAll(files);
			const what = moving ? 'videos' : 'cards';
			status = '';
			if (result === 'needs-tap') status = `All ${files.length} ${what} ready. Tap Save all again.`;
			if (result === 'downloaded') status = `Saved all ${files.length} ${what}.`;
		} catch (err) {
			if (err instanceof DOMException && err.name === 'AbortError') return;
			console.error(err);
			status = 'Could not save the cards. Try again?';
		} finally {
			busy = null;
		}
	}
</script>

<svelte:window bind:innerWidth={viewportW} bind:innerHeight={viewportH} {onkeydown} />

<div
	class="viewer"
	role="dialog"
	aria-modal="true"
	aria-label="Your {deck.year} wrap"
	style:--drag="{dragY}px"
	style:--duration="{duration}s"
>
	<div class="stage" style:opacity={1 - Math.min(dragY / 600, 0.5)}>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="tap-area"
			{onpointerdown}
			{onpointermove}
			{onpointerup}
			{onpointercancel}
			style:width="{1080 * scale}px"
		>
			<ScaledCard {scale}>
				{#key index}
					<CardFrame theme={deck.theme} year={deck.year} animate>
						<Card stats={deck.stats} year={deck.year} />
					</CardFrame>
				{/key}
			</ScaledCard>

			<div class="progress" aria-hidden="true">
				{#each cards as c, i (c.id)}
					<span class="segment">
						{#if i < index}
							<span class="fill full"></span>
						{:else if i === index}
							{#key index}
								<span
									class="fill running"
									class:paused={held || busy !== null}
									onanimationend={next}
								></span>
							{/key}
						{/if}
					</span>
				{/each}
			</div>

			{#if track}
				<button
					class="sound"
					class:hint={blocked}
					type="button"
					aria-label={blocked ? 'Play the music' : muted ? 'Turn the music on' : 'Mute the music'}
					onpointerdown={(e) => e.stopPropagation()}
					onpointerup={(e) => e.stopPropagation()}
					onclick={toggleSound}
				>
					<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
						<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
						{#if muted || blocked}
							<path
								d="M16 9l5 6M21 9l-5 6"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
							/>
						{:else}
							<path
								d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
								stroke="currentColor"
								stroke-width="2"
								fill="none"
								stroke-linecap="round"
							/>
						{/if}
					</svg>
					{#if blocked}<span>Tap for sound</span>{/if}
				</button>
			{/if}

			<button
				class="close"
				type="button"
				aria-label="Close"
				onpointerdown={(e) => e.stopPropagation()}
				onpointerup={(e) => e.stopPropagation()}
				onclick={onclose}
			>
				<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
					<path
						d="M6 6l12 12M18 6L6 18"
						stroke="currentColor"
						stroke-width="2.2"
						stroke-linecap="round"
					/>
				</svg>
			</button>
		</div>
	</div>

	<div class="actions" style:height="{ACTIONS_H}px">
		<span class="sr-only" aria-live="polite">Card {index + 1} of {cards.length}</span>
		{#if devTools.enabled}
			<button
				type="button"
				class="ghost"
				aria-pressed={devTools.safeZones}
				onclick={() => (devTools.safeZones = !devTools.safeZones)}
				title="Toggle safe zones (z)"
			>
				Zones
			</button>
		{/if}
		<button type="button" class="ghost" onclick={saveAll} disabled={busy !== null}>
			{busy === 'all' ? 'Making…' : 'Save all'}
		</button>
		<button type="button" class="primary" onclick={share} disabled={busy !== null}>
			{busy === 'share' ? 'Making…' : shareable ? 'Share' : 'Download'}
		</button>
		{#if status}
			<p class="status" role="status">{status}</p>
		{/if}
	</div>
</div>

<style>
	.viewer {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		flex-direction: column;
		align-items: center;
		background: #000;
		color: #fff;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}

	.stage {
		flex: 1;
		display: grid;
		place-items: center;
		transform: translateY(var(--drag)) scale(calc(1 - var(--drag) / 4000));
		transition: transform 200ms ease-out;
	}

	.tap-area {
		position: relative;
		border-radius: 10px;
		overflow: hidden;
		cursor: pointer;
	}

	.progress {
		position: absolute;
		top: 10px;
		left: 10px;
		right: 10px;
		display: flex;
		gap: 4px;
		pointer-events: none;
	}

	.segment {
		position: relative;
		flex: 1;
		height: 3px;
		border-radius: 2px;
		background: rgb(255 255 255 / 0.35);
		overflow: hidden;
	}

	.fill {
		position: absolute;
		inset: 0;
		background: #fff;
		transform-origin: left;
	}

	.fill.running {
		animation: progress var(--duration) linear both;
	}

	.fill.paused {
		animation-play-state: paused;
	}

	.fill.full {
		animation: none;
		transform: none;
	}

	@keyframes progress {
		from {
			transform: scaleX(0);
		}
	}

	.close {
		position: absolute;
		top: 22px;
		right: 10px;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 999px;
		color: #fff;
		filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.6));
	}

	.actions {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		width: 100%;
		padding-bottom: env(safe-area-inset-bottom);
	}

	.actions button {
		height: 44px;
		padding: 0 20px;
		border-radius: 999px;
		font: 600 15px/1 var(--font-ui);
	}

	.actions button:disabled {
		opacity: 0.6;
	}

	.primary {
		background: #fff;
		color: #000;
	}

	.ghost {
		background: rgb(255 255 255 / 0.12);
		color: #fff;
	}

	.ghost[aria-pressed='true'] {
		background: rgb(255 0 80 / 0.5);
	}

	.status {
		position: absolute;
		bottom: calc(100% + 8px);
		padding: 6px 12px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.75);
		font: 500 14px/1.2 var(--font-ui);
	}

	@media (prefers-reduced-motion: reduce) {
		.fill.running {
			animation-duration: calc(var(--duration) * 1.5);
		}
	}
	/* Opening: the dark backdrop opens out from the middle and the first card zooms up into place. */
	.viewer {
		animation: viewer-open 520ms cubic-bezier(0.3, 0.7, 0.2, 1) both;
	}
	.viewer .tap-area {
		animation: card-zoom 760ms cubic-bezier(0.2, 1.25, 0.35, 1) both;
	}
	.viewer .actions {
		animation: actions-in 400ms 380ms ease-out both;
	}
	@keyframes viewer-open {
		from {
			clip-path: circle(0% at 50% 50%);
			background: rgb(0 0 0 / 0.4);
		}
		to {
			clip-path: circle(75% at 50% 50%);
		}
	}
	@keyframes card-zoom {
		from {
			transform: scale(0.35) rotate(-10deg);
			opacity: 0;
			border-radius: 40px;
		}
		60% {
			opacity: 1;
		}
	}
	@keyframes actions-in {
		from {
			transform: translateY(24px);
			opacity: 0;
		}
	}

	.sound {
		position: absolute;
		top: 22px;
		right: 54px;
		display: flex;
		align-items: center;
		gap: 6px;
		height: 40px;
		min-width: 40px;
		justify-content: center;
		border-radius: 999px;
		color: #fff;
		filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.6));
	}
	.sound.hint {
		padding: 0 14px 0 10px;
		background: rgb(0 0 0 / 0.55);
		font: 600 14px/1 var(--font-ui);
		filter: none;
		animation: hint 1.6s ease-in-out infinite;
	}
	@keyframes hint {
		50% {
			transform: scale(1.06);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.viewer,
		.viewer .tap-area,
		.viewer .actions,
		.sound.hint {
			animation: none;
		}
	}
</style>
