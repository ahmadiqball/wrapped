import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
	NotAStravaExport,
	localStart,
	parse,
	parseActivities,
	sportOf
} from '#lib/sources/strava/parse.ts';
import { recapOf } from '#lib/sources/strava/ui/recap.ts';
import { compute, readYears } from '#lib/sources/strava/compute.ts';

const csv = readFileSync(
	new URL('../fixtures/strava-sample/activities.csv', import.meta.url),
	'utf8'
);
const tz = process.env.TZ;
afterEach(() => {
	if (tz === undefined) delete process.env.TZ;
	else process.env.TZ = tz;
});

describe('Strava parsing', () => {
	it('turns UTC dates into local time', () => {
		process.env.TZ = 'Asia/Jakarta';
		expect(localStart('Mar 10, 2024, 6:03:02 PM')).toBe('2024-03-11T01:03');
		expect(localStart('Mar 10, 2024, 6:03:02\u202fPM')).toBe('2024-03-11T01:03');
		expect(localStart('nope')).toBeNull();
		expect(localStart('')).toBeNull();
	});

	it('groups Strava types into sports', () => {
		expect(
			[
				'Run',
				'Trail Run',
				'Virtual Ride',
				'E-Bike Ride',
				'Swim',
				'Weight Training',
				'Kayaking'
			].map(sportOf)
		).toEqual(['run', 'run', 'ride', 'ride', 'swim', 'gym', 'other']);
	});

	it('reads metres from the second Distance column', () => {
		const a = parseActivities(csv).find((x) => x.name === 'First marathon!!')!;
		expect(a).toMatchObject({ distance: 42410, moving: 15127, climb: 214, sport: 'run' });
		expect(a.file).toMatch(/^activities\/\d+\.gpx\.gz$/);
	});

	it('reads a lone Distance column as km', () => {
		const [a] = parseActivities(
			'Activity Date,Activity Type,Distance,Elapsed Time\n"Mar 10, 2024, 6:03:02 PM",Run,10.5,3600\n'
		);
		expect(a).toMatchObject({ distance: 10500, moving: 3600, name: 'Run', file: null });
	});

	it('reads swims in metres and ignores distance logged in the gym', () => {
		const rows = parseActivities(
			'Activity Date,Activity Type,Distance\n"Mar 10, 2024, 6:03:02 PM",Swim,"1,500"\n"Mar 11, 2024, 6:03:02 PM",Weight Training,0.8\n'
		);
		expect(rows.map((x) => x.distance)).toEqual([1500, 0]);
	});

	it('finds activities.csv in the zip and refuses other files', async () => {
		const zip = zipSync({
			'export_1/activities.csv': strToU8(csv),
			'export_1/x.csv': strToU8('a')
		});
		expect((await parse(new File([zip as BlobPart], 'e.zip'))).length).toBeGreaterThan(100);
		await expect(parse(new File(['a,b\n1,2\n'], 'x.csv'))).rejects.toThrow(NotAStravaExport);
	});
});

describe('Strava stats', () => {
	const all = parseActivities(csv);
	const s = compute(all, 2026);

	it('lists years and keeps them apart', () => {
		expect(readYears(all)).toEqual([2026, 2025]);
		expect(s.activities.every((a) => a.start.startsWith('2026'))).toBe(true);
	});

	it('adds up the year', () => {
		expect(s.count).toBe(s.activities.length);
		expect(s.sports[0].sport).toBe('run');
		expect(s.months.reduce((a, b) => a + b, 0)).toBeCloseTo(s.moving);
		expect(s.weekdays.reduce((a, b) => a + b, 0)).toBe(s.count);
		expect(s.highest?.name).toBe('Sunrise on the ridge');
		expect(s.streak!.days).toBeGreaterThanOrEqual(2);
	});

	it('copes with an empty year', () => {
		expect(compute(all, 2019)).toMatchObject({
			count: 0,
			busiestMonth: null,
			streak: null,
			longest: null
		});
	});
});

describe('Strava routes in a year', () => {
	it('leaves out matches and gym sessions, which are tangles, but still counts them', () => {
		const spot = {
			points: [[0, 0] as [number, number], [50, 50] as [number, number]],
			center: null
		};
		const placed = { ...spot, center: [41.4, 2.2] as [number, number] };
		const base = parseActivities(csv)[0];
		const made = (
			[
				['Run', spot],
				['Football (Soccer)', spot],
				['Workout', placed],
				['Kayaking', placed]
			] as const
		).map(([type, route]) => ({
			...base,
			type,
			sport: sportOf(type),
			route,
			start: '2026-03-01T08:00'
		}));
		const stats = compute(made, 2026);
		expect(stats.count).toBe(4);
		expect(stats.activities.filter((a) => a.route).map((a) => a.type)).toEqual(['Run', 'Kayaking']);
	});

	it('recaps one sport: runs and trail runs, with numbers from those alone', () => {
		const route = {
			points: [[0, 0] as [number, number], [50, 50] as [number, number]],
			center: null
		};
		const base = parseActivities(csv)[0];
		const made = ['Run', 'Trail Run', 'Run', 'Hike', 'Walk'].map((type, i) => ({
			...base,
			type,
			sport: sportOf(type),
			route: i === 2 ? null : route, // a treadmill run: counted, not drawn
			distance: 10_000,
			start: `2026-03-0${i + 1}T08:00`
		}));
		const recap = recapOf(compute(made, 2026));
		expect(recap.routes.map((a) => a.type)).toEqual(['Run', 'Trail Run']);
		expect(recap).toMatchObject({
			title: '3 runs in 2026',
			line: 'On 3 days, 2 with a route',
			distance: 30_000
		});
	});
});
