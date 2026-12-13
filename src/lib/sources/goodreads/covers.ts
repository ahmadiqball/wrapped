/**
 * Covers from Open Library, inlined as data: URLs so PNG export never trips over
 * cross-origin images. Open Library (and the archive.org redirect it sends) answer with
 * CORS headers, so this needs no proxy. Lookups by ISBN are rate-limited per IP, so keep
 * concurrency low and treat any failure as "no cover".
 */
import type { GoodreadsStats, Tone } from './types';
import { saturation, toHex } from './ui/color';

export function coverUrl(isbn13: string): string {
	return `https://covers.openlibrary.org/b/isbn/${isbn13}-M.jpg?default=false`;
}

export async function fetchAsDataUrl(url: string, signal: AbortSignal): Promise<string | null> {
	try {
		const res = await fetch(url, { signal });
		if (!res.ok) return null;
		const blob = await res.blob();
		if (!blob.type.startsWith('image/') || blob.size < 1000) return null; // 1×1 "no cover" pixels
		return await new Promise((resolve) => {
			const reader = new FileReader();
			reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
			reader.onerror = () => resolve(null);
			reader.readAsDataURL(blob);
		});
	} catch {
		return null;
	}
}

/**
 * Colours and a blurred copy of a cover. The blur comes from shrinking the cover to a few
 * pixels and scaling it back up in steps, not from a CSS or canvas filter, so it looks the
 * same in every browser and in exported PNGs.
 */
export async function toneOf(dataUrl: string): Promise<Tone | null> {
	try {
		const img = new Image();
		img.src = dataUrl;
		await img.decode();
		const step = (src: CanvasImageSource, w: number, h: number) => {
			const c = document.createElement('canvas');
			[c.width, c.height] = [w, h];
			const ctx = c.getContext('2d')!;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(src, 0, 0, w, h);
			return c;
		};
		const tiny = step(img, 6, 9);
		const px = tiny.getContext('2d')!.getImageData(0, 0, 6, 9).data;
		const sum = [0, 0, 0];
		let vivid: [number, number, number] | null = null;
		let best = 0;
		for (let i = 0; i < px.length; i += 4) {
			const rgb: [number, number, number] = [px[i], px[i + 1], px[i + 2]];
			rgb.forEach((c, k) => (sum[k] += c));
			// Saturated and not too dark: the colour a person would call "the cover's colour".
			const score = saturation(rgb) * (Math.max(...rgb) / 255);
			if (score > best) [best, vivid] = [score, rgb];
		}
		const n = px.length / 4;
		const blur = step(step(step(tiny, 24, 36), 96, 144), 240, 360).toDataURL('image/jpeg', 0.85);
		return {
			blur,
			base: toHex([sum[0] / n, sum[1] / n, sum[2] / n]),
			vivid: vivid && best > 0.3 ? toHex(vivid) : null
		};
	} catch {
		return null;
	}
}

export async function loadCovers(
	stats: GoodreadsStats,
	onProgress?: (done: number, total: number, partial: GoodreadsStats) => void,
	{ concurrency = 4, timeoutMs = 8000 } = {}
): Promise<GoodreadsStats> {
	const isbns = [...new Set(stats.books.map((b) => b.isbn13).filter((i): i is string => !!i))];
	const covers: Record<string, string> = { ...stats.covers };
	const tones: Record<string, Tone> = { ...stats.tones };
	const snapshot = () => ({ ...stats, covers: { ...covers }, tones: { ...tones } });
	const todo = isbns.filter((i) => !(i in covers));
	let done = isbns.length - todo.length;
	onProgress?.(done, isbns.length, stats);

	const worker = async () => {
		for (let isbn = todo.shift(); isbn; isbn = todo.shift()) {
			const data = await fetchAsDataUrl(coverUrl(isbn), AbortSignal.timeout(timeoutMs));
			if (data) {
				covers[isbn] = data;
				const tone = await toneOf(data);
				if (tone) tones[isbn] = tone;
			}
			onProgress?.(++done, isbns.length, snapshot());
		}
	};
	await Promise.all(Array.from({ length: concurrency }, worker));

	return snapshot();
}
