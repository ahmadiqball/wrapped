import { mount, tick, unmount } from 'svelte';
import { domToBlob } from 'modern-screenshot';
import ExportHost from './ExportHost.svelte';
import { CARD_H, CARD_W } from './canvas';
import { lockLines } from './lines';
import type { CardDef, Deck, StickerDef } from './types';

/**
 * Wait until everything the capture needs is really there. Skipping this is how you get
 * blank PNGs: fonts not loaded yet, or images still decoding.
 */
export async function waitForAssets(node: HTMLElement): Promise<void> {
	await document.fonts.ready;

	const images = [...node.querySelectorAll('img')];
	await Promise.all(
		images.map(async (img) => {
			if (import.meta.env.DEV && !isInlineOrSameOrigin(img.currentSrc || img.src)) {
				console.warn(
					`[export] ${img.src} is cross-origin; it will only appear in the PNG if it is served with CORS headers.`
				);
			}
			if (!img.complete) {
				await new Promise((resolve) => {
					img.addEventListener('load', resolve, { once: true });
					img.addEventListener('error', resolve, { once: true });
				});
			}
			await img.decode().catch(() => {});
		})
	);
}

function isInlineOrSameOrigin(src: string): boolean {
	if (!src || src.startsWith('data:') || src.startsWith('blob:')) return true;
	return new URL(src, location.href).origin === location.origin;
}

/** Render one card offscreen at 1080 × 1920, static, and capture it as a PNG at scale 1. */
export async function renderCardPng<Stats>(deck: Deck<Stats>, card: CardDef<Stats>): Promise<Blob> {
	const host = document.createElement('div');
	host.setAttribute('aria-hidden', 'true');
	Object.assign(host.style, {
		position: 'fixed',
		top: '0',
		left: `-${CARD_W * 2}px`,
		width: `${CARD_W}px`,
		height: `${CARD_H}px`,
		pointerEvents: 'none'
	});
	document.body.append(host);

	const instance = mount(ExportHost<Stats>, { target: host, props: { deck, card } });
	try {
		await tick();
		const node = host.firstElementChild;
		if (!(node instanceof HTMLElement)) throw new Error('Card did not render');
		await waitForAssets(node);
		lockLines(node);

		const blob = await domToBlob(node, {
			width: CARD_W,
			height: CARD_H,
			scale: 1,
			type: 'image/png'
		});
		if (!blob) throw new Error('Capture returned nothing');
		return blob;
	} finally {
		await unmount(instance);
		host.remove();
	}
}

/**
 * Memoised PNGs for one deck. Renders run one at a time so prerendering never fights
 * the viewer's animations for the main thread more than it has to.
 */
export function createPngCache<Stats>(deck: Deck<Stats>) {
	const cache = new Map<string, Promise<Blob>>();
	const ready = new Map<string, Blob>();
	let queue: Promise<unknown> = Promise.resolve();

	function get(card: CardDef<Stats>): Promise<Blob> {
		let pending = cache.get(card.id);
		if (!pending) {
			pending = queue.then(() => renderCardPng(deck, card));
			queue = pending.catch(() => {});
			pending.then(
				(blob) => ready.set(card.id, blob),
				() => cache.delete(card.id) // let a failed render be retried
			);
			cache.set(card.id, pending);
		}
		return pending;
	}

	return {
		get,
		/** The PNG if it has already finished rendering. Sharing needs this to stay inside the tap's user activation. */
		peek: (card: CardDef<Stats>) => ready.get(card.id)
	};
}

export type PngCache<Stats> = ReturnType<typeof createPngCache<Stats>>;

/** Render a sticker (see-through, as tall as its content) and capture it as a PNG. */
export async function renderStickerPng<Stats>(
	sticker: StickerDef<Stats>,
	stats: Stats
): Promise<Blob> {
	const host = document.createElement('div');
	host.setAttribute('aria-hidden', 'true');
	Object.assign(host.style, {
		position: 'fixed',
		top: '0',
		left: `-${CARD_W * 2}px`,
		width: `${CARD_W}px`,
		pointerEvents: 'none'
	});
	document.body.append(host);

	const instance = mount(sticker.component, { target: host, props: { stats, pick: sticker.pick } });
	try {
		await tick();
		const node = host.firstElementChild;
		if (!(node instanceof HTMLElement)) throw new Error('Sticker did not render');
		await waitForAssets(node);
		lockLines(node);
		const blob = await domToBlob(node, {
			width: node.offsetWidth,
			height: node.offsetHeight,
			scale: 1,
			type: 'image/png'
		});
		if (!blob) throw new Error('Capture returned nothing');
		return blob;
	} finally {
		await unmount(instance);
		host.remove();
	}
}
