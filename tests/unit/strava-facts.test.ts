import { describe, expect, it } from 'vitest';
import { compute } from '#lib/sources/strava/compute.ts';
import {
	areasOf,
	clockOf,
	heightFor,
	quickRun,
	recordsOf,
	roadAndTrail,
	threePeaks
} from '#lib/sources/strava/facts.ts';
import { busiestSpot } from '#lib/sources/strava/maps/index.ts';
import { nearestTown } from '#lib/sources/strava/maps/places.ts';
import { personas, scales } from '#lib/sources/strava/persona.ts';
import type { Activity } from '#lib/sources/strava/types.ts';
import { columnsFor } from '#lib/sources/strava/ui/draw.ts';
import { clockTime, hourWindow, timeOfDay } from '#lib/sources/strava/ui/format.ts';

let n = 0;
const run = (over: Partial<Activity> = {}): Activity => ({
	id: String(++n),
	name: 'Run',
	type: 'Run',
	sport: 'run',
	start: `2026-03-${String((n % 28) + 1).padStart(2, '0')}T06:30`,
	distance: 8000,
	moving: 2880,
	climb: 20,
	file: null,
	route: null,
	...over
});
const times = (count: number, over: Partial<Activity> = {}) =>
	Array.from({ length: count }, () => run(over));
const at = (lat: number, lon: number) => ({
	points: [
		[0, 0],
		[900, 900]
	] as [number, number][],
	center: [lat, lon] as [number, number]
});

describe('Strava facts', () => {
	it('tells trail from road by climbing per km', () => {
		const s = compute([...times(3), run({ climb: 400, moving: 8640 })], 2026);
		const { road, trail, share } = roadAndTrail(s);
		expect([road.length, trail.length, share]).toEqual([3, 1, 0.5]);
	});

	it('finds the quickest 10 km, then 5 km, ignoring longer runs', () => {
		const ten = run({ distance: 10_200, moving: 3000 });
		const fast21 = run({ distance: 21_100, moving: 5000 });
		const five = run({ distance: 5050, moving: 1400 });
		expect(quickRun(compute([ten, fast21, five], 2026))).toEqual({ km: 10, run: ten });
		expect(quickRun(compute([fast21, five], 2026))).toEqual({ km: 5, run: five });
		expect(quickRun(compute([fast21], 2026))).toBeNull();
	});

	it('reads the clock', () => {
		const s = compute(
			[...times(7), run({ start: '2026-04-01T22:23' }), run({ start: '2026-04-02T01:30' })],
			2026
		);
		const c = clockOf(s)!;
		expect(c.earliest.start).toContain('01:30');
		expect(c.latest.start).toContain('22:23');
		expect([c.peak, c.am]).toEqual([6, 8]);
		expect(clockOf(compute(times(3), 2026))).toBeNull();
	});

	it('needs three different placed mountains for the 3D records', () => {
		const route = at(-7, 110);
		const far = run({ distance: 40_000, climb: 900, moving: 20_000, route });
		const long = run({ distance: 30_000, climb: 800, moving: 40_000, route });
		const high = run({ distance: 20_000, climb: 2500, moving: 15_000, route });
		const rest = times(8);
		expect(threePeaks(compute([...rest, far, long, high], 2026))).toEqual([far, long, high]);
		expect(threePeaks(compute([...rest, far, long], 2026))).toBeNull();
		expect(recordsOf(compute([...rest, far, long], 2026))?.far).toEqual(far);
		expect(recordsOf(compute(times(2), 2026))).toBeNull();
	});

	it('counts areas, not villages', () => {
		const s = compute(
			[
				run({ route: at(-6.9, 107.6) }),
				run({ route: at(-6.95, 107.7) }),
				run({ route: at(-6.2, 106.8) })
			],
			2026
		);
		expect(areasOf(s)).toBe(2);
	});

	it('copes with a year of gym only', () => {
		const s = compute(
			times(12, { sport: 'gym', type: 'Weight Training', distance: 0, climb: 0 }),
			2026
		);
		expect(clockOf(s)).toBeNull();
		expect(recordsOf(s)).toBeNull();
		expect(quickRun(s)).toBeNull();
		expect(personas(s)[0].name).toBeTruthy();
		for (const x of scales(s)) expect(x.at >= 0 && x.at <= 1).toBe(true);
	});

	it('keeps last year to compare with', () => {
		const s = compute([run({ start: '2025-01-01T06:00', distance: 5000 }), run()], 2026);
		expect(s.last).toMatchObject({ year: 2025, count: 1, distance: 5000 });
		expect(s.last!.days[0]).toBe(5000);
		expect(compute([run()], 2026).last).toBeNull();
	});

	it('picks something to climb against', () => {
		expect(heightFor(30_000)?.name).toBe('Everest');
		expect(heightFor(4000)?.name).toBe('Mount Fuji');
		expect(heightFor(100)).toBeNull();
	});
});

describe('Strava personas', () => {
	const who = (list: Activity[]) => personas(compute(list, 2026))[0].id;
	it('follows the numbers', () => {
		expect(who(times(20, { start: '2026-03-04T05:30' }))).toBe('early-bird');
		expect(who(times(20, { start: '2026-03-04T21:30' }))).toBe('night-owl');
		expect(who(times(20, { start: '2026-03-04T12:10' }))).toBe('regular');
		expect(who(times(20, { start: '2026-03-04T12:10', climb: 400 }))).toBe('mountain-goat');
		expect(who(times(20, { start: '2026-03-07T12:10' }))).toBe('weekend-warrior');
	});
});

describe('Strava maps', () => {
	it('gives a route to the big city nearby, unless a town is really close', () => {
		const towns = [
			{ name: 'City', at: [0, 0] as [number, number], pull: 12 },
			{ name: 'Town', at: [0, 0.15] as [number, number], pull: 3 }
		];
		expect(nearestTown([0, 0.08], towns)).toBe('City');
		expect(nearestTown([0, 0.14], towns)).toBe('Town');
		expect(nearestTown([5, 5], towns)).toBeNull();
	});

	it('finds where most routes pass', () => {
		const here: [number, number][] = [
			[107.6, -6.9],
			[107.601, -6.901]
		];
		const spot = busiestSpot([here, here, [[110, -7]]])!;
		expect(spot.at[0]).toBeCloseTo(107.6, 1);
		expect(busiestSpot([])).toBeNull();
	});
});

describe('Strava formatting', () => {
	it('writes times the way people say them', () => {
		expect([clockTime(3849), clockTime(1863)]).toEqual(['1:04:09', '31:03']);
		expect([timeOfDay(0), timeOfDay(871), timeOfDay(1440)]).toEqual([
			'12:00 am',
			'2:31 pm',
			'12:00 am'
		]);
		expect([hourWindow(17), hourWindow(11), hourWindow(23)]).toEqual([
			'5–6 pm',
			'11 am–12 pm',
			'11 pm–12 am'
		]);
	});

	it('fills the last row of the grid where it can', () => {
		for (const count of [6, 12, 48, 81, 100]) {
			const cols = columnsFor(count, 936, 1112);
			expect(count % cols === 0 || count % cols > cols / 2).toBe(true);
		}
	});
});
