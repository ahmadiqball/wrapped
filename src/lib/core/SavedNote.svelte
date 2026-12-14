<!--
	Says files were just downloaded, with a Share button where the browser can share them.
	On Android the share menu opens by itself right away. The browser only allows that shortly
	after a tap, so after a long wait (a video) the button is the way in. Goes away by itself.
-->
<script module lang="ts">
	/** Closes the note on screen: cards, stickers and the Stories each show one, but only one at a time. */
	let closeLast: (() => void) | null = null;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { canShareFiles, device, shareFiles, type CardFile } from './share';

	interface Props {
		files: CardFile[];
		onclose: () => void;
		/** The share menu is open. */
		sharing?: boolean;
	}

	let { files, onclose, sharing = $bindable(false) }: Props = $props();

	const on = device();
	const shares = $derived(
		canShareFiles(files[0].blob.type === 'video/mp4' ? 'video/mp4' : 'image/png')
	);

	onMount(() => {
		closeLast?.();
		const mine = () => onclose();
		closeLast = mine;
		if (on === 'android' && shares) void share();
		return () => {
			if (closeLast === mine) closeLast = null;
		};
	});

	$effect(() => {
		if (sharing) return;
		const timer = setTimeout(onclose, 12_000);
		return () => clearTimeout(timer);
	});

	async function share() {
		if (sharing) return;
		sharing = true;
		let done = false;
		try {
			done = (await shareFiles(files)) === 'shared';
		} catch (err) {
			// The files are already saved, so a failed share loses nothing.
			console.error('[share]', err);
		}
		sharing = false;
		if (done) onclose();
	}
</script>

<div class="saved" role="status">
	<span>
		{files.length > 1 ? `${files.length} cards saved` : 'Saved'} to your {on === 'android'
			? 'gallery'
			: 'downloads'}
	</span>
	{#if shares}<button type="button" onclick={share}>Share</button>{/if}
</div>

<style>
	.saved {
		position: fixed;
		bottom: var(--note-bottom, 24px);
		left: 50%;
		z-index: 60;
		display: flex;
		align-items: center;
		gap: 14px;
		min-height: 48px;
		padding: 4px 20px;
		border-radius: 999px;
		background: var(--color-paper);
		color: var(--color-ink);
		font: 600 15px/1.2 var(--font-ui);
		white-space: nowrap;
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.4);
		translate: -50%;
	}
	button {
		min-height: 40px;
		margin-right: -8px;
		padding: 0 8px;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
