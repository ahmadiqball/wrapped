/**
 * Smaller copies of big pictures, for places that draw them small: video frames, and the card
 * thumbnails on the page (a 1080 × 1920 photo unpacked for a 180px thumbnail makes scrolling
 * stutter). Copies are kept, so a picture used on several cards is shrunk once.
 */
import { getContext, setContext } from 'svelte';

const slimmed = new Map<string, Promise<string>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = reject;
		img.src = src;
	});
}

export async function slim(src: string, width: number): Promise<string> {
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

const THUMB = Symbol('thumbnail');

/** Call in a component whose cards are only ever shown small, like the grid of cards. */
export const markThumbnails = () => setContext(THUMB, true);

/** Is this card drawn as a small thumbnail? Never true for saved images and videos. */
export const inThumbnail = () => getContext<boolean | undefined>(THUMB) === true;
