/**
 * Counts visits, and people who made a wrap, with GoatCounter, which sets no cookies. Only a page address or one
 * of the fixed names below is ever sent, never anything from someone's file.
 *
 * The request is made here instead of loading GoatCounter's own script, so no outside code
 * runs on pages where people open their data. Fields: https://www.goatcounter.com/help/pixel
 */
import { SITE_CREDIT } from './canvas';

const ENDPOINT = 'https://ahmadiqball.goatcounter.com/count';

function send(fields: Record<string, string>) {
	// Only the real site counts: not local runs, preview deploys or automated browsers.
	if (location.hostname !== SITE_CREDIT || navigator.webdriver) return;
	const query = new URLSearchParams({ ...fields, rnd: Math.random().toString(36).slice(2, 7) });
	try {
		navigator.sendBeacon(`${ENDPOINT}?${query}`);
	} catch {
		// Counting must never get in anyone's way.
	}
}

/** A page was opened. `from` is the site that linked here, for the first page only. */
export function countVisit(path: string, from = ''): void {
	send({ p: path, t: document.title, ...(from && { r: from }) });
}

/**
 * Someone made a wrap from their own file. Each person counts once: in "people", the total, and
 * once per deck, e.g. "people-strava". "Person" means this browser: a note in localStorage
 * remembers it was counted, and is never sent.
 */
export function countPerson(deck: string): void {
	for (const name of ['people', `people-${deck}`]) {
		// Not under session.ts's prefix: its weekly clean-up would drop this and count people twice.
		const key = `wrapped-counted:${name}`;
		try {
			if (localStorage.getItem(key)) continue;
			localStorage.setItem(key, '1');
		} catch {
			continue; // Without storage there's no telling who was counted; better too low than too high.
		}
		send({ p: name, e: 'true' });
	}
}
