<!--
	Saving one card or the whole deck: first pick image or video (or, for a card that has one,
	a see-through overlay), then wait while it's made.
	It covers the viewer, which stands still and takes no taps until this closes. Making can
	be cancelled. Once made, it downloads by itself and this closes. Only an iPhone may need one
	more tap: there the way into Photos is the share menu, which opens on a tap (see share.ts).
-->
<script lang="ts" generics="Stats">
	import { onMount } from 'svelte';
	import { cardFileName } from './deck';
	import { renderStickerPng, type PngCache } from './export';
	import { downloadFiles, savesByShare, shareFiles, type CardFile } from './share';
	import type { VideoCache } from './video';
	import type { CardDef, Deck, StickerDef } from './types';

	interface Props {
		deck: Deck<Stats>;
		/** Every card in the Stories, in order. */
		cards: CardDef<Stats>[];
		/** Position of the one card to save, or null for all of them. */
		only: number | null;
		pngs: PngCache<Stats>;
		videos: VideoCache<Stats>;
		/** Can this browser make videos? null while still finding out. */
		canVideo: boolean | null;
		/** Gets the files once they're downloaded; nothing when closed without saving that way. */
		onclose: (saved?: CardFile[]) => void;
	}

	let { deck, cards, only, pngs, videos, canVideo, onclose }: Props = $props();

	type Kind = 'image' | 'video' | 'overlay';

	let step = $state<'choose' | 'overlays' | 'making' | 'ready'>('choose');
	let kind = $state<Kind>('image');
	let error = $state('');
	let progress = $state({ card: 0, part: 0 });
	let files: CardFile[] = [];
	let job: AbortController | null = null;
	let dialog = $state<HTMLElement>();

	// Taken once: the deck can gain a card half-way if details arrive late.
	// svelte-ignore state_referenced_locally
	const picked =
		only === null ? cards.map((card, i) => ({ card, i })) : [{ card: cards[only], i: only }];
	const many = picked.length > 1;
	const percent = $derived(Math.round(((progress.card + progress.part) / picked.length) * 100));
	const what = $derived(`${kind}${many ? 's' : ''}`);
	/** See-through versions of this card, if it has any. */
	const overlays = $derived(
		many
			? []
			: (deck.stickers ?? []).filter((s) => s.card === picked[0].card.id && !s.skip?.(deck.stats))
	);

	// Each step swaps the buttons, so bring the focus back in or keys would reach the page behind.
	$effect(() => {
		void step;
		dialog?.focus();
	});

	onMount(() => {
		const { overflow } = document.body.style;
		document.body.style.overflow = 'hidden';
		// Start on the image right away: it's the quick one, and this hides the wait.
		if (!many) pngs.get(picked[0].card).catch(() => {});
		return () => {
			document.body.style.overflow = overflow;
			job?.abort();
		};
	});

	const isAbort = (err: unknown) => err instanceof DOMException && err.name === 'AbortError';

	async function make(as: Kind) {
		kind = as;
		error = '';
		step = 'making';
		progress = { card: 0, part: 0 };
		const mine = new AbortController();
		job = mine;
		try {
			const made: CardFile[] = [];
			for (const [n, { card, i }] of picked.entries()) {
				progress = { card: n, part: 0 };
				const blob =
					as === 'image'
						? (pngs.peek(card) ?? (await pngs.get(card)))
						: (videos.peek(card) ??
							(await videos.get(
								card,
								(done, total) => {
									if (!mine.signal.aborted) progress = { card: n, part: done / total };
								},
								mine.signal
							)));
				if (mine.signal.aborted) return;
				const ext = as === 'video' ? 'mp4' : 'png';
				made.push({ blob, filename: cardFileName(deck.slug, deck.year, i, card.id, ext) });
			}
			files = made;
			await save();
		} catch (err) {
			if (isAbort(err) || mine.signal.aborted) return;
			console.error('[save]', err);
			error = `Could not make the ${what}. Try again?`;
			step = 'choose';
		}
	}

	async function makeOverlay(sticker: StickerDef<Stats>) {
		kind = 'overlay';
		error = '';
		step = 'making';
		progress = { card: 0, part: 0 };
		const mine = new AbortController();
		job = mine;
		try {
			const blob = await renderStickerPng(sticker, deck.stats);
			if (mine.signal.aborted) return;
			files = [{ blob, filename: `${deck.slug}-${deck.year}-overlay-${sticker.id}.png` }];
			await save();
		} catch (err) {
			if (mine.signal.aborted) return;
			console.error('[save]', err);
			error = 'Could not make the overlay. Try again?';
			step = 'choose';
		}
	}

	async function save() {
		error = '';
		const type = kind === 'video' ? 'video/mp4' : 'image/png';
		if (!savesByShare(type)) {
			await downloadFiles(files);
			return onclose(files);
		}
		try {
			if ((await shareFiles(files)) === 'shared') return onclose();
		} catch (err) {
			console.error('[save]', err);
			error = 'That did not work. Try again?';
		}
		step = 'ready';
	}

	function cancel() {
		job?.abort();
		job = null;
		step = 'choose';
	}

	function onkeydown(e: KeyboardEvent) {
		// Nothing typed here may reach the viewer, which uses arrows and space.
		e.stopPropagation();
		if (e.key === 'Escape' && step !== 'making') onclose();
		if (e.key !== 'Tab' || !dialog) return;
		const stops = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled)')];
		const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
		if (document.activeElement === edge || document.activeElement === dialog) {
			e.preventDefault();
			(e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
		}
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class="scrim"
	onclick={(e) => {
		if (e.target === e.currentTarget && step !== 'making') onclose();
	}}
>
	<div
		bind:this={dialog}
		class="sheet"
		role="dialog"
		aria-modal="true"
		aria-labelledby="save-title"
		tabindex="-1"
		{onkeydown}
	>
		{#if step === 'choose'}
			<h2 id="save-title">{many ? `Save all ${picked.length} cards` : 'Save this card'}</h2>
			<div class="kinds" class:three={overlays.length > 0}>
				<button type="button" onclick={() => make('image')}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<rect x="5" y="2.5" width="14" height="19" rx="3" />
						<path d="M5.5 17l4.5-5 4 4 2-2 3 3" />
						<circle cx="14.5" cy="8" r="1.4" />
					</svg>
					<b>Image{many ? 's' : ''}</b>
					<span>Still picture, ready in {many ? 'under a minute' : 'a moment'}</span>
				</button>
				<button type="button" disabled={canVideo !== true} onclick={() => make('video')}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<rect x="5" y="2.5" width="14" height="19" rx="3" />
						<path d="M10 8.5v7l5.5-3.5z" />
					</svg>
					<b>Video{many ? 's' : ''}</b>
					<span>
						{#if canVideo === false}This browser can't make videos
						{:else}15 seconds, moving. Takes 1 to 2 minutes{many ? ' per card' : ''}{/if}
					</span>
				</button>
				{#if overlays.length}
					<button
						type="button"
						onclick={() => (overlays.length === 1 ? makeOverlay(overlays[0]) : (step = 'overlays'))}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<rect x="5" y="2.5" width="14" height="19" rx="3" stroke-dasharray="2.5 2.5" />
							<path d="M8.5 15.5l2.5-3 2 2 1.5-1.5 1.5 2.5" />
						</svg>
						<b>Overlay</b>
						<span>See-through, for your own photo</span>
					</button>
				{/if}
			</div>
			{#if error}<p role="alert">{error}</p>{/if}
			<button type="button" class="quiet" onclick={() => onclose()}>Close</button>
		{:else if step === 'overlays'}
			<h2 id="save-title">Which overlay?</h2>
			<div class="list">
				{#each overlays as o (o.id)}
					<button type="button" onclick={() => makeOverlay(o)}>{o.name}</button>
				{/each}
			</div>
			<button type="button" class="quiet" onclick={() => (step = 'choose')}>Back</button>
		{:else if step === 'making'}
			<h2 id="save-title">
				Making {many ? `${kind} ${progress.card + 1} of ${picked.length}` : `the ${kind}`}…
			</h2>
			<div
				class="bar"
				role="progressbar"
				aria-label="Progress"
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={percent}
			>
				<i style:width="{Math.max(3, percent)}%"></i>
			</div>
			<p>
				{#if kind === 'video'}{percent}%. Keep this page open and your screen on.
				{:else}Almost there.{/if}
			</p>
			<button type="button" class="quiet" onclick={cancel}>Cancel</button>
		{:else}
			<h2 id="save-title">Your {many ? `${picked.length} ${what} are` : `${what} is`} ready</h2>
			<button type="button" class="go" onclick={save}>Save to Photos</button>
			<p>
				Then pick <b>
					Save {many ? `${picked.length} ` : ''}{kind === 'video' ? 'Video' : 'Image'}{many
						? 's'
						: ''}
				</b> in the menu.
			</p>
			{#if error}<p role="alert">{error}</p>{/if}
			<button type="button" class="quiet" onclick={() => onclose()}>Close</button>
		{/if}
	</div>
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgb(0 0 0 / 0.6);
		animation: fade 180ms ease-out both;
	}
	.sheet {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 18px;
		width: min(100%, 400px);
		padding: 24px;
		border-radius: 26px;
		background: var(--color-paper);
		color: var(--color-ink);
		font-family: var(--font-ui);
		text-align: center;
		outline: none;
		animation: rise 260ms cubic-bezier(0.2, 0.9, 0.3, 1) both;
	}
	h2 {
		font-size: 22px;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.02em;
	}
	.kinds {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.kinds.three {
		grid-template-columns: 1fr 1fr 1fr;
		gap: 8px;
	}
	.kinds.three button {
		padding: 16px 6px;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.list button {
		min-height: 48px;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: #fff;
		font-size: 16px;
		font-weight: 700;
	}
	.list button:hover {
		background: var(--color-sun);
	}
	.kinds button {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 20px 12px;
		border: 2px solid var(--color-ink);
		border-radius: 18px;
		background: #fff;
	}
	.kinds button:hover:not(:disabled) {
		background: var(--color-sun);
	}
	.kinds button:disabled {
		opacity: 0.5;
	}
	svg {
		width: 44px;
		height: 44px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.kinds b {
		font-size: 18px;
	}
	.kinds span,
	p {
		font-size: 14px;
		line-height: 1.35;
		color: rgb(34 26 16 / 0.72);
	}
	p[role='alert'] {
		font-weight: 600;
		color: #8a1f0a;
	}
	.bar {
		height: 10px;
		overflow: hidden;
		border-radius: 999px;
		background: rgb(34 26 16 / 0.12);
	}
	.bar i {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--color-coral), var(--color-sun));
		transition: width 200ms linear;
	}
	.go,
	.quiet {
		min-height: 46px;
		border-radius: 999px;
		font-size: 16px;
		font-weight: 700;
	}
	.go {
		background: var(--color-ink);
		color: var(--color-paper);
	}
	.quiet:hover {
		background: rgb(34 26 16 / 0.08);
	}
	button:focus-visible {
		outline: 3px solid var(--color-violet);
		outline-offset: 2px;
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes rise {
		from {
			transform: translateY(24px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.scrim,
		.sheet {
			animation: none;
		}
	}
</style>
