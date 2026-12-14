/**
 * One shared audio element for the Stories soundtrack.
 *
 * Browsers only let a page start sound from a tap or click. Loading a file takes a few
 * seconds after that tap, so `prime` is called inside the tap itself: it starts the track
 * and pauses it straight away, which counts as "the person allowed sound" for later.
 */
let audio: HTMLAudioElement | null = null;
let wanted = false;

function element(src: string): HTMLAudioElement {
	audio ??= Object.assign(new Audio(), { loop: true, preload: 'auto' });
	const url = new URL(src, location.href).href;
	if (audio.src !== url) audio.src = url;
	return audio;
}

/** Call from a tap or click handler, before any slow work. */
export function prime(src: string): void {
	const a = element(src);
	if (wanted) return;
	a.muted = true;
	a.play()
		.then(() => {
			if (!wanted) a.pause();
		})
		.catch(() => {})
		.finally(() => {
			a.muted = false;
		});
}

/** Start the track from the top. Resolves false when the browser blocked it. */
export async function play(src: string): Promise<boolean> {
	const a = element(src);
	wanted = true;
	a.currentTime = 0;
	a.muted = false;
	try {
		await a.play();
		return true;
	} catch {
		return false;
	}
}

/** Hold the track where it is, e.g. while a video is being made. */
export function pause(): void {
	audio?.pause();
}

/** Carry on after `pause`; does nothing once stopped. */
export function resume(): void {
	if (wanted) audio?.play().catch(() => {});
}

export function stop(): void {
	wanted = false;
	audio?.pause();
}

export function setMuted(muted: boolean): void {
	if (audio) audio.muted = muted;
}
