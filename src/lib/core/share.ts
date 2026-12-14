export type ShareResult = 'shared' | 'cancelled' | 'downloaded' | 'needs-tap';

/** Can this browser hand a file of this type to the native share sheet (and so to Instagram)? */
export function canShareFiles(type: 'image/png' | 'video/mp4' = 'image/png'): boolean {
	if (typeof navigator === 'undefined' || !navigator.canShare) return false;
	const name = type === 'video/mp4' ? 'probe.mp4' : 'probe.png';
	const probe = new File([new Uint8Array()], name, { type });
	return navigator.canShare({ files: [probe] });
}

/**
 * Share a card file (PNG or MP4) through the share sheet, or download it where file sharing is unsupported.
 *
 * `navigator.share` must be called during a tap. If the PNG took too long to render, the
 * browser may refuse with NotAllowedError; the caller should then ask for one more tap
 * (the PNG is cached by then, so the second tap shares instantly).
 */
export async function shareOrDownload(blob: Blob, filename: string): Promise<ShareResult> {
	const file = new File([blob], filename, { type: blob.type || 'image/png' });

	if (navigator.canShare?.({ files: [file] })) {
		try {
			await navigator.share({ files: [file] });
			return 'shared';
		} catch (err) {
			if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
			if (err instanceof DOMException && err.name === 'NotAllowedError') return 'needs-tap';
			throw err;
		}
	}

	download(blob, filename);
	return 'downloaded';
}

export interface CardFile {
	blob: Blob;
	filename: string;
}

/** Open the share sheet with one or more files. Call it straight from a tap. */
export async function shareFiles(files: CardFile[]): Promise<Exclude<ShareResult, 'downloaded'>> {
	try {
		await navigator.share({
			files: files.map(({ blob, filename }) => new File([blob], filename, { type: blob.type }))
		});
		return 'shared';
	} catch (err) {
		if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
		if (err instanceof DOMException && err.name === 'NotAllowedError') return 'needs-tap';
		throw err;
	}
}

/** Each file downloads on its own, a moment apart (the browser may ask once to allow it). */
export async function downloadFiles(files: CardFile[]): Promise<void> {
	for (const [i, { blob, filename }] of files.entries()) {
		if (i) await new Promise((resolve) => setTimeout(resolve, 400));
		download(blob, filename);
	}
}

/**
 * Where a saved picture can end up. Android puts downloads in the gallery by itself. On an
 * iPhone or iPad a web page can't reach Photos: downloads go to Files, and the only way into
 * Photos is "Save Image" or "Save Video" in the share sheet.
 */
export function device(): 'ios' | 'android' | 'desktop' {
	if (typeof navigator === 'undefined') return 'desktop';
	const ua = navigator.userAgent;
	// iPads say they're Macs, but no Mac has a touch screen.
	if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
		return 'ios';
	}
	return /Android/.test(ua) ? 'android' : 'desktop';
}

export function download(blob: Blob, filename: string): void {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
