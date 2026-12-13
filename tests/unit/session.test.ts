import { afterEach, describe, expect, it, vi } from 'vitest';
import { KEEP_MS, forget, persist, restore } from '#lib/core/session.ts';

/** A localStorage stand-in that refuses values longer than `limit` characters. */
function fakeStorage(limit = Infinity) {
	const data = new Map<string, string>();
	return {
		get length() {
			return data.size;
		},
		key: (i: number) => [...data.keys()][i] ?? null,
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => {
			if (v.length > limit) throw new DOMException('full', 'QuotaExceededError');
			data.set(k, v);
		},
		removeItem: (k: string) => void data.delete(k),
		data
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

describe('session', () => {
	it('round-trips data and forgets it', () => {
		vi.stubGlobal('localStorage', fakeStorage());
		expect(persist('x', { a: [1, 2] })).toBe(true);
		expect(restore('x')).toEqual({ a: [1, 2] });
		forget('x');
		expect(restore('x')).toBeNull();
	});

	it('reports a full store and drops the stale copy', () => {
		vi.stubGlobal('localStorage', fakeStorage(60));
		expect(persist('x', 'small')).toBe(true);
		expect(persist('x', 'a'.repeat(100))).toBe(false);
		expect(restore('x')).toBeNull();
	});

	it('copes with no storage at all', () => {
		vi.stubGlobal('localStorage', undefined);
		expect(persist('x', 1)).toBe(false);
		expect(restore('x')).toBeNull();
	});

	it('keeps data for a week, then clears it and any other expired entry', () => {
		const s = fakeStorage();
		vi.stubGlobal('localStorage', s);
		vi.useFakeTimers();
		persist('x', 'kept');
		persist('y', 'also');
		vi.advanceTimersByTime(KEEP_MS - 1000);
		expect(restore('x')).toBe('kept');
		vi.advanceTimersByTime(2000);
		expect(restore('x')).toBeNull();
		expect(s.data.size).toBe(0); // 'y' swept too
	});

	it('drops entries saved in the old format, which have no expiry', () => {
		const s = fakeStorage();
		s.setItem('wrapped-for-anything:x', JSON.stringify({ a: 1 }));
		vi.stubGlobal('localStorage', s);
		expect(restore('x')).toBeNull();
		expect(s.data.size).toBe(0);
	});
});
