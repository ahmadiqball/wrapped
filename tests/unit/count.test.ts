import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sweep } from '#lib/core/session.ts';
import { countPerson, countVisit } from '#lib/core/count.ts';

const beacon = vi.fn(() => true);
function open(hostname: string, webdriver = false) {
	vi.stubGlobal('location', { hostname });
	vi.stubGlobal('navigator', { webdriver, sendBeacon: beacon });
	vi.stubGlobal('document', { title: 'Strava' });
	const kept = new Map<string, string>();
	vi.stubGlobal('localStorage', {
		get length() {
			return kept.size;
		},
		key: (i: number) => [...kept.keys()][i] ?? null,
		removeItem: (k: string) => void kept.delete(k),
		getItem: (k: string) => kept.get(k) ?? null,
		setItem: (k: string, v: string) => void kept.set(k, v)
	});
}
const sent = () => {
	const url = new URL(String(beacon.mock.calls[0]?.at(0)));
	return { to: url.origin + url.pathname, ...Object.fromEntries(url.searchParams), rnd: '' };
};

describe('visit counter', () => {
	beforeEach(() => beacon.mockClear());
	afterEach(() => vi.unstubAllGlobals());

	it('counts a visit with the page and where it came from', () => {
		open('wrapped.ahmadiqball.com');
		countVisit('/strava', 'https://www.instagram.com/');
		expect(sent()).toEqual({
			to: 'https://ahmadiqball.goatcounter.com/count',
			p: '/strava',
			t: 'Strava',
			r: 'https://www.instagram.com/',
			rnd: ''
		});
	});

	it('counts a person once in total and once per deck', () => {
		open('wrapped.ahmadiqball.com');
		for (const deck of ['strava', 'strava', 'goodreads', 'strava']) {
			countPerson(deck);
			sweep(); // the clean-up on every page load must not forget who was counted
		}
		const names = beacon.mock.calls.map((c) =>
			new URL(String((c as unknown[])[0])).searchParams.get('p')
		);
		expect(names).toEqual(['people', 'people-strava', 'people-goodreads']);
	});

	it('stays quiet anywhere but the live site, and for automated browsers', () => {
		open('localhost');
		countVisit('/');
		open('wrapped-git-branch.vercel.app');
		countVisit('/');
		open('wrapped.ahmadiqball.com', true);
		countVisit('/');
		expect(beacon).not.toHaveBeenCalled();
	});
});
