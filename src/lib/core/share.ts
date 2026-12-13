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

/**
 * Several card files at once, kept as separate files (no zip). Where the share sheet takes
 * files they all go in one share, so a phone can save them straight to its photos; else
 * each one downloads on its own, a moment apart (the browser may ask once to allow it).
 */
export async function shareOrDownloadAll(
	files: { blob: Blob; filename: string }[]
): Promise<ShareResult> {
	const asFiles = files.map(
		({ blob, filename }) => new File([blob], filename, { type: blob.type || 'image/png' })
	);
	if (navigator.canShare?.({ files: asFiles })) {
		try {
			await navigator.share({ files: asFiles });
			return 'shared';
		} catch (err) {
			if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
			if (err instanceof DOMException && err.name === 'NotAllowedError') return 'needs-tap';
			throw err;
		}
	}
	for (const [i, { blob, filename }] of files.entries()) {
		if (i) await new Promise((resolve) => setTimeout(resolve, 400));
		download(blob, filename);
	}
	return 'downloaded';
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
