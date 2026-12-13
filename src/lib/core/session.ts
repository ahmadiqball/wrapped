/**
 * Keeps a page's loaded data in this browser's localStorage, so closing the tab or coming
 * back later doesn't lose the wrap. Every entry carries an expiry and is dropped once it
 * passes, so a reading or watching history doesn't linger on a shared device. Nothing in it
 * is ever sent anywhere, so the privacy promise still holds.
 *
 * Storage is small (about 5 MB per site), and pictures stored as data: URLs can outgrow it
 * on a big library. `persist` reports failure instead of throwing, so callers can retry with
 * less (e.g. without the pictures, which are simply fetched again after a reload).
 */

const PREFIX = 'wrapped-for-anything:';

/** How long a saved wrap is kept: a week from when it was last saved. */
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

interface Entry {
	value: unknown;
	expires: number;
}

function store(): Storage | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null; // storage disabled, e.g. some private modes
	}
}

function read(s: Storage, fullKey: string): Entry | null {
	try {
		const raw = s.getItem(fullKey);
		const entry = raw ? (JSON.parse(raw) as Partial<Entry>) : null;
		if (entry && typeof entry.expires === 'number' && entry.expires > Date.now()) {
			return entry as Entry;
		}
	} catch {
		// unreadable: treat as gone
	}
	s.removeItem(fullKey);
	return null;
}

/** Drops every expired (or unreadable) entry of this site. Cheap; called on each restore. */
export function sweep(): void {
	const s = store();
	if (!s) return;
	const keys = Array.from({ length: s.length }, (_, i) => s.key(i)).filter(
		(k): k is string => !!k?.startsWith(PREFIX)
	);
	for (const k of keys) read(s, k);
}

export function restore<T>(key: string): T | null {
	const s = store();
	if (!s) return null;
	sweep();
	return (read(s, PREFIX + key)?.value as T | undefined) ?? null;
}

/** Saves `value` under `key` for a week; false if storage is full or unavailable. */
export function persist(key: string, value: unknown): boolean {
	const s = store();
	if (!s) return false;
	const entry: Entry = { value, expires: Date.now() + KEEP_MS };
	try {
		s.setItem(PREFIX + key, JSON.stringify(entry));
		return true;
	} catch {
		s.removeItem(PREFIX + key); // don't leave an older, stale copy behind
		return false;
	}
}

export function forget(...keys: string[]): void {
	for (const key of keys) store()?.removeItem(PREFIX + key);
}
