/**
 * Moving cards as video. The card is mounted offscreen with its motion on, every animation
 * is paused, and the clock is stepped one frame at a time: seek, snapshot, encode. Because
 * frames are drawn one by one rather than recorded live, the video is smooth however slow
 * the phone is; a slow phone just takes longer to make it.
 */
import { mount, tick, unmount } from 'svelte';
import {
	createContext,
	destroyContext,
	domToCanvas,
	domToForeignObjectSvg
} from 'modern-screenshot';
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny';
import ExportHost from './ExportHost.svelte';
import { CARD_H, CARD_W } from './canvas';
import { waitForAssets } from './export';
import { lockLines } from './lines';
import type { CardDef, Deck } from './types';

export interface VideoOptions {
	/** Length of the clip in seconds: one classic Story segment, so it posts without being cut. */
	seconds?: number;
	fps?: number;
	onProgress?: (done: number, total: number) => void;
	signal?: AbortSignal;
}

/** Can this browser encode H.264 video (WebCodecs)? Older browsers fall back to PNG. */
export async function canRecordVideo(): Promise<boolean> {
	if (typeof VideoEncoder === 'undefined') return false;
	try {
		const { supported } = await VideoEncoder.isConfigSupported({
			codec: 'avc1.640028',
			width: CARD_W,
			height: CARD_H,
			bitrate: 8_000_000,
			framerate: 30
		});
		return supported === true;
	} catch {
		return false;
	}
}

/**
 * Each frame's snapshot carries a full copy of every picture in the card, so a wall of 130
 * posters at 500px each makes every frame slow. Pictures shown small are swapped for
 * copies sized to how big they are drawn (with room for a slow zoom), in the offscreen
 * card only. Copies are kept, so a poster used on several cards is shrunk once.
 */
const slimmed = new Map<string, Promise<string>>();
const DATA_URL = /url\(["']?(data:image\/[^"')]+)["']?\)/;

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = reject;
		img.src = src;
	});
}

async function slim(src: string, width: number): Promise<string> {
	const bucket = Math.ceil(width / 64) * 64;
	const key = `${bucket}|${src}`;
	let done = slimmed.get(key);
	if (!done) {
		done = loadImage(src).then((img) => {
			if (img.naturalWidth <= bucket * 1.2) return src;
			const canvas = document.createElement('canvas');
			canvas.width = bucket;
			canvas.height = Math.round((img.naturalHeight / img.naturalWidth) * bucket);
			canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
			return canvas.toDataURL('image/jpeg', 0.86);
		});
		slimmed.set(key, done);
	}
	return done.catch(() => src);
}

async function slimPictures(node: HTMLElement) {
	const jobs: Promise<void>[] = [];
	for (const el of node.querySelectorAll<HTMLElement>('*')) {
		const w = el.offsetWidth;
		const h = el.offsetHeight;
		if (!w || !h) continue;
		if (el instanceof HTMLImageElement && el.src.startsWith('data:image/')) {
			const ratio = el.naturalWidth && el.naturalHeight ? el.naturalWidth / el.naturalHeight : 1;
			// object-fit: cover can need more width than the box when the box is taller.
			const need = Math.max(w, h * ratio) * 1.3;
			jobs.push(
				slim(el.src, need).then((small) => {
					if (small !== el.src) el.src = small;
				})
			);
			continue;
		}
		const bg = DATA_URL.exec(el.style.backgroundImage);
		if (bg) {
			const src = bg[1];
			jobs.push(
				loadImage(src)
					.then((img) => slim(src, Math.max(w, (h * img.naturalWidth) / img.naturalHeight) * 1.3))
					.then((small) => {
						if (small !== src) el.style.backgroundImage = `url("${small}")`;
					})
					.catch(() => {})
			);
		}
	}
	await Promise.all(jobs);
}

/**
 * Copying a whole card's styles is the slow part of a snapshot, and only a few elements
 * move. So the card is copied once, and for each frame only the moving elements' animated
 * properties are written onto the copy before it is drawn. This pairs each moving element
 * with its twin in the copy by walking both trees side by side.
 */
function pairMoving(
	live: Element,
	copy: Element,
	moving: Set<Element>,
	pairs: Map<Element, Element>
) {
	if (moving.has(live)) pairs.set(live, copy);
	const copies = [...copy.children];
	let j = 0;
	for (const child of live.children) {
		// The copy may hold extra nodes (inlined <style>); skip to the next same-tag twin.
		while (j < copies.length && copies[j].tagName.toLowerCase() !== child.tagName.toLowerCase())
			j++;
		if (j >= copies.length) return;
		pairMoving(child, copies[j], moving, pairs);
		j++;
	}
}

/** Animated CSS properties per element, from the animations' own keyframes. */
function animatedProps(animations: Animation[]): Map<Element, Set<string>> {
	const props = new Map<Element, Set<string>>();
	for (const a of animations) {
		const effect = a.effect;
		if (!(effect instanceof KeyframeEffect) || !effect.target || effect.pseudoElement) continue;
		const set = props.get(effect.target) ?? new Set<string>();
		for (const frame of effect.getKeyframes()) {
			for (const key of Object.keys(frame)) {
				if (['offset', 'easing', 'composite', 'computedOffset'].includes(key)) continue;
				set.add(key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));
			}
		}
		props.set(effect.target, set);
	}
	return props;
}

/**
 * Walls repeat each poster several times, and every repeat in the copy is another full
 * picture to decode on every frame. Each distinct background picture goes into one style
 * rule instead, shared by every tile that shows it.
 */
function sharePictures(root: Element) {
	const rules = new Map<string, string>();
	for (const el of root.querySelectorAll<HTMLElement>('[style]')) {
		const bg = DATA_URL.exec(el.style.backgroundImage);
		if (!bg) continue;
		let name = rules.get(bg[1]);
		if (!name) {
			name = `wfa-pic-${rules.size}`;
			rules.set(bg[1], name);
		}
		el.style.removeProperty('background-image');
		el.classList.add(name);
	}
	if (!rules.size) return;
	const style = document.createElement('style');
	style.textContent = [...rules]
		.map(([url, name]) => `.${name}{background-image:url("${url}")!important}`)
		.join('\n');
	root.prepend(style);
}

function svgImage(svg: Element): Promise<HTMLImageElement> {
	const xml = new XMLSerializer().serializeToString(svg);
	return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`);
}

/** Pause every animation in the card and put it at `ms` on the card's clock. */
function seek(animations: Animation[], ms: number) {
	for (const a of animations) a.currentTime = ms;
}

/**
 * The snapshot is an SVG copy of the card with its computed styles. A copied animation
 * would restart from zero in that copy and override the frame we seeked to, so copies get
 * none: they show exactly the styles of the moment.
 */
function stripMotion(node: Node) {
	if (node instanceof HTMLElement || node instanceof SVGElement) {
		node.style.setProperty('animation', 'none', 'important');
		node.style.setProperty('transition', 'none', 'important');
	}
}

export async function renderCardVideo<Stats>(
	deck: Deck<Stats>,
	card: CardDef<Stats>,
	{ seconds = 15, fps = 30, onProgress, signal }: VideoOptions = {}
): Promise<Blob> {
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
	const instance = mount(ExportHost<Stats>, {
		target: host,
		props: { deck, card, animate: true }
	});

	let context: Awaited<ReturnType<typeof createContext>> | undefined;
	try {
		await tick();
		const node = host.firstElementChild;
		if (!(node instanceof HTMLElement)) throw new Error('Card did not render');
		await waitForAssets(node);
		await slimPictures(node);
		await waitForAssets(node);
		lockLines(node);

		const animations = node.getAnimations({ subtree: true });
		for (const a of animations) a.pause();

		context = await createContext(node, {
			width: CARD_W,
			height: CARD_H,
			scale: 1,
			onCloneEachNode: stripMotion
		});

		const frame = document.createElement('canvas');
		frame.width = CARD_W;
		frame.height = CARD_H;
		const ctx = frame.getContext('2d');
		if (!ctx) throw new Error('No 2D canvas');

		// One styled copy of the card; each frame patches only what moves.
		const props = animatedProps(animations);
		seek(animations, 0);
		const svg = await domToForeignObjectSvg(context);
		const root = [...(svg.querySelector('foreignObject')?.children ?? [])].find(
			(el) => el.tagName.toLowerCase() === node.tagName.toLowerCase()
		);
		const pairs = new Map<Element, Element>();
		if (root) {
			pairMoving(node, root, new Set(props.keys()), pairs);
			sharePictures(root);
		}
		const fast = pairs.size === props.size;
		if (!fast) console.warn('[video] could not pair every moving element; using full snapshots');

		const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
		const source = new CanvasSource(frame, { codec: 'avc', bitrate: QUALITY_HIGH });
		output.addVideoTrack(source, { frameRate: fps });
		await output.start();

		const total = Math.round(seconds * fps);
		for (let i = 0; i < total; i++) {
			if (signal?.aborted) {
				await output.cancel();
				throw new DOMException('Stopped', 'AbortError');
			}
			seek(animations, (i * 1000) / fps);
			let shot: CanvasImageSource;
			if (fast) {
				for (const [live, copy] of pairs) {
					const style = getComputedStyle(live);
					const target = (copy as HTMLElement).style;
					for (const prop of props.get(live) ?? []) {
						target.setProperty(prop, style.getPropertyValue(prop), 'important');
					}
				}
				shot = await svgImage(svg);
			} else {
				shot = await domToCanvas(context);
			}
			ctx.clearRect(0, 0, CARD_W, CARD_H);
			ctx.drawImage(shot, 0, 0, CARD_W, CARD_H);
			await source.add(i / fps, 1 / fps);
			onProgress?.(i + 1, total);
		}
		source.close();
		await output.finalize();
		const buffer = output.target.buffer;
		if (!buffer) throw new Error('Video came out empty');
		return new Blob([buffer], { type: 'video/mp4' });
	} finally {
		if (context) destroyContext(context);
		await unmount(instance);
		host.remove();
	}
}

/**
 * Memoised videos for one deck, made one at a time. `onProgress` follows whichever card is
 * being made for the caller that asked for it; `signal` stops it, and it can be asked for again.
 */
export function createVideoCache<Stats>(deck: Deck<Stats>) {
	const cache = new Map<string, Promise<Blob>>();
	const ready = new Map<string, Blob>();
	let queue: Promise<unknown> = Promise.resolve();

	function get(
		card: CardDef<Stats>,
		onProgress?: (done: number, total: number) => void,
		signal?: AbortSignal
	): Promise<Blob> {
		let pending = cache.get(card.id);
		if (!pending) {
			pending = queue.then(() => renderCardVideo(deck, card, { onProgress, signal }));
			queue = pending.catch(() => {});
			cache.set(card.id, pending);
			pending.then(
				(blob) => ready.set(card.id, blob),
				() => cache.delete(card.id)
			);
			// Asking again right after a cancel must start over, not join the one being stopped.
			signal?.addEventListener('abort', () => {
				if (!ready.has(card.id)) cache.delete(card.id);
			});
		}
		return pending;
	}

	return { get, peek: (card: CardDef<Stats>) => ready.get(card.id) };
}

export type VideoCache<Stats> = ReturnType<typeof createVideoCache<Stats>>;
