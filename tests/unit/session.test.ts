import { afterEach, describe, expect, it, vi } from 'vitest';
import { forget, persist, restore } from '#lib/core/session.ts';

/** A sessionStorage stand-in that refuses values longer than `limit` characters. */
function fakeStorage(limit = Infinity) {
	const data = new Map<string, string>();
	return {
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => {
			if (v.length > limit) throw new DOMException('full', 'QuotaExceededError');
			data.set(k, v);
		},
		removeItem: (k: string) => void data.delete(k)
	};
}

afterEach(() => vi.unstubAllGlobals());

describe('session', () => {
	it('round-trips data and forgets it', () => {
		vi.stubGlobal('sessionStorage', fakeStorage());
		expect(persist('x', { a: [1, 2] })).toBe(true);
		expect(restore('x')).toEqual({ a: [1, 2] });
		forget('x');
		expect(restore('x')).toBeNull();
	});

	it('reports a full store and drops the stale copy', () => {
		vi.stubGlobal('sessionStorage', fakeStorage(20));
		expect(persist('x', 'small')).toBe(true);
		expect(persist('x', 'a'.repeat(100))).toBe(false);
		expect(restore('x')).toBeNull();
	});

	it('copes with no storage at all', () => {
		vi.stubGlobal('sessionStorage', undefined);
		expect(persist('x', 1)).toBe(false);
		expect(restore('x')).toBeNull();
	});
});
