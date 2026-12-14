<!-- See-through pictures to lay over your own photos, each with one button that saves it (and, on Android, then opens the share menu). -->
<script lang="ts" generics="Stats">
	import { renderStickerPng } from '#lib/core/export.ts';
	import SavedNote from '#lib/core/SavedNote.svelte';
	import { downloadFiles, savesByShare, shareFiles, type CardFile } from '#lib/core/share.ts';
	import type { StickerDef } from '#lib/core/types.ts';

	interface Props {
		stickers: StickerDef<Stats>[];
		stats: Stats;
		/** Start of the file names, e.g. "strava-2026". */
		slug: string;
	}

	let { stickers, stats, slug }: Props = $props();

	const shown = $derived(stickers.filter((s) => !s.skip?.(stats)));
	/** PNGs already made, so a second tap shares at once (see share.ts). */
	let made: { stats: Stats; pngs: Record<string, Blob> } | null = null;
	let busy = $state<string | null>(null);
	let note = $state('');
	let widths = $state<number[]>([]);
	let heights = $state<number[]>([]);
	let saved = $state.raw<CardFile[]>([]);

	async function save(s: StickerDef<Stats>) {
		if (busy) return;
		busy = s.id;
		note = '';
		saved = [];
		try {
			if (made?.stats !== stats) made = { stats, pngs: {} };
			const blob = (made.pngs[s.id] ??= await renderStickerPng(s, stats));
			const files = [{ blob, filename: `${slug}-sticker-${s.id}.png` }];
			if (!savesByShare('image/png')) {
				await downloadFiles(files);
				saved = files;
			} else if ((await shareFiles(files)) === 'needs-tap')
				note = 'Ready. Tap once more to save it.';
		} catch {
			note = "That one couldn't be made. Try again.";
		} finally {
			busy = null;
		}
	}
</script>

{#if shown.length}
	<section class="flex flex-col gap-4">
		<div>
			<h2 class="text-2xl font-bold tracking-tight">Stickers for your own photos</h2>
			<p class="muted mt-1 max-w-[60ch]">
				See-through pictures. Save one, then add it on top of a photo in your Instagram Story.
			</p>
		</div>
		<ul class="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
			{#each shown as s, i (s.id)}
				{@const Sticker = s.component}
				{@const scale = (widths[i] ?? 0) / 1080}
				<li class="flex flex-col gap-2">
					<div class="photo" bind:clientWidth={widths[i]}>
						<div
							class="real"
							bind:offsetHeight={heights[i]}
							style:transform="translateY(-50%) scale({Math.min(
								scale,
								((widths[i] ?? 0) * 1.2) / (heights[i] || 1)
							)})"
						>
							<Sticker {stats} pick={s.pick} />
						</div>
					</div>
					<button type="button" class="btn-ghost" disabled={busy !== null} onclick={() => save(s)}>
						{busy === s.id ? 'Making it…' : `Save ${s.name.toLowerCase()}`}
					</button>
				</li>
			{/each}
		</ul>
		<p role="status" class="min-h-6 font-medium">{note}</p>
	</section>
	{#if saved.length}<SavedNote files={saved} onclose={() => (saved = [])} />{/if}
{/if}

<style>
	/* Stands in for your photo, so white words show up. */
	.photo {
		position: relative;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border-radius: 1rem;
		background: linear-gradient(170deg, #6d7f8c, #56685c 45%, #2c3a30);
	}
	.real {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 1080px;
		margin-left: -540px;
		transform-origin: center;
	}
</style>
