export type ShareResult = 'shared' | 'cancelled' | 'downloaded' | 'needs-tap';

/** Can this browser hand a PNG to the native share sheet (and so to Instagram)? */
export function canShareFiles(): boolean {
	if (typeof navigator === 'undefined' || !navigator.canShare) return false;
	const probe = new File([new Uint8Array()], 'probe.png', { type: 'image/png' });
	return navigator.canShare({ files: [probe] });
}

/**
 * Share a PNG through the share sheet, or download it where file sharing is unsupported.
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
