/**
 * Keeps a page's loaded data in this tab's sessionStorage, so a reload or a trip back from
 * another page doesn't lose it. sessionStorage belongs to the tab and is cleared when the
 * tab closes, and nothing in it is ever sent anywhere, so the privacy promise still holds.
 *
 * Storage is small (about 5 MB per site), and pictures stored as data: URLs can outgrow it
 * on a big library. `persist` reports failure instead of throwing, so callers can retry with
 * less (e.g. without the pictures, which are simply fetched again after a reload).
 */

const PREFIX = 'wrapped-for-anything:';

function store(): Storage | null {
	try {
		return typeof sessionStorage === 'undefined' ? null : sessionStorage;
	} catch {
		return null; // storage disabled, e.g. some private modes
	}
}

export function restore<T>(key: string): T | null {
	try {
		const raw = store()?.getItem(PREFIX + key);
		return raw ? (JSON.parse(raw) as T) : null;
	} catch {
		return null;
	}
}

/** Saves `value` under `key`; false if storage is full or unavailable. */
export function persist(key: string, value: unknown): boolean {
	const s = store();
	if (!s) return false;
	try {
		s.setItem(PREFIX + key, JSON.stringify(value));
		return true;
	} catch {
		s.removeItem(PREFIX + key); // don't leave an older, stale copy behind
		return false;
	}
}

export function forget(...keys: string[]): void {
	for (const key of keys) store()?.removeItem(PREFIX + key);
}
