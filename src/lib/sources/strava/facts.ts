/**
 * Facts the cards are built from, worked out from a year's stats. Pure, no drawing.
 *
 * Strava exports call road and trail runs alike "Run", so a run counts as trail by how hilly
 * it is. Checked against one real year: road runs stay under about 12 m of climbing per km,
 * trail runs start around 20.
 */
import type { Activity, Sport, StravaStats } from './types';

const HILLY = 15;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export const isHilly = (a: Activity) => a.distance > 0 && a.climb / (a.distance / 1000) >= HILLY;

export const movingOf = (list: Activity[]) => sum(list.map((a) => a.moving));
export const distanceOf = (list: Activity[]) => sum(list.map((a) => a.distance));

/** Minutes after midnight. */
export const startMinute = (a: Activity) =>
	Number(a.start.slice(11, 13)) * 60 + Number(a.start.slice(14, 16));

/** The activity with the most of something, or null when none has any. */
export function most(list: Activity[], of: (a: Activity) => number): Activity | null {
	let best: Activity | null = null;
	for (const a of list) if (of(a) > (best ? of(best) : 0)) best = a;
	return best;
}

export const runsOf = (s: StravaStats) =>
	s.activities.filter((a) => a.sport === 'run' && a.distance > 0);

/** The year's three longest races that have a route; without any, its three longest runs. */
export function topRuns(activities: Activity[]): { list: Activity[]; races: number } {
	const runs = activities
		.filter((a) => a.sport === 'run' && a.route)
		.sort((a, b) => b.distance - a.distance);
	const races = runs.filter((a) => a.race);
	return { list: (races.length ? races : runs).slice(0, 3), races: races.length };
}

export function roadAndTrail(s: StravaStats) {
	const runs = runsOf(s);
	const trail = runs.filter(isHilly);
	const road = runs.filter((a) => !isHilly(a));
	const time = movingOf(runs);
	return { road, trail, share: time ? movingOf(trail) / time : 0 };
}

/** Mostly off-road? Decides between trail and city photos. Judged by time, like the split. */
export function isTrailYear(s: StravaStats): boolean {
	const out = s.activities.filter((a) => a.distance > 0);
	const wild = out.filter((a) => a.sport === 'hike' || isHilly(a));
	return movingOf(wild) > movingOf(out) / 2;
}

/** Strava's own types, grouped, most time first. */
export function byType(s: StravaStats): { type: string; count: number; moving: number }[] {
	const types = new Map<string, { type: string; count: number; moving: number }>();
	for (const a of s.activities) {
		const t = types.get(a.type) ?? { type: a.type, count: 0, moving: 0 };
		t.count++;
		t.moving += a.moving;
		types.set(a.type, t);
	}
	return [...types.values()].sort((a, b) => b.moving - a.moving);
}

/** Quickest whole run of about this length (up to 8% over). Not Strava's "best efforts". */
export function quickest(s: StravaStats, metres: number): Activity | null {
	return most(
		runsOf(s).filter((a) => a.distance >= metres && a.distance < metres * 1.08 && a.moving > 0),
		(a) => a.distance / a.moving
	);
}

/** The run the "quickest" card is about: 10 km, else 5 km. */
export function quickRun(s: StravaStats): { km: 5 | 10; run: Activity } | null {
	const ten = quickest(s, 10_000);
	if (ten) return { km: 10, run: ten };
	const five = quickest(s, 5000);
	return five && { km: 5, run: five };
}

export interface Clock {
	sport: Sport;
	list: Activity[];
	earliest: Activity;
	latest: Activity;
	/** Minutes after midnight. */
	average: number;
	/** The hour most of them start in, 0 to 23. */
	peak: number;
	am: number;
}

/** When the main outdoor sport starts; null with too few to say anything. */
export function clockOf(s: StravaStats): Clock | null {
	const outdoors = s.sports.filter((t) => t.distance > 0).sort((a, b) => b.count - a.count)[0];
	if (!outdoors) return null;
	const list = s.activities.filter((a) => a.sport === outdoors.sport && a.distance > 0);
	if (list.length < 8) return null;
	const sorted = [...list].sort((a, b) => startMinute(a) - startMinute(b));
	const hours = Array.from({ length: 24 }, () => 0);
	for (const a of list) hours[Math.floor(startMinute(a) / 60)]++;
	return {
		sport: outdoors.sport,
		list,
		earliest: sorted[0],
		latest: sorted[sorted.length - 1],
		average: Math.round(sum(list.map(startMinute)) / list.length),
		peak: hours.indexOf(Math.max(...hours)),
		am: list.filter((a) => startMinute(a) < 720).length
	};
}

export interface Records {
	/** Furthest one in the main outdoor sport. */
	far: Activity;
	/** Longest by time, any sport. */
	long: Activity;
	high: Activity | null;
	/** Best average pace over at least 3 km; runs only. */
	quick: Activity | null;
	early: Activity | null;
	late: Activity | null;
}

export function recordsOf(s: StravaStats): Records | null {
	const clock = clockOf(s);
	const far = most(clock?.list ?? s.activities, (a) => a.distance);
	const long = most(s.activities, (a) => a.moving);
	if (!far || !long || s.count < 5) return null;
	return {
		far,
		long,
		high: s.highest && s.highest.climb >= 100 ? s.highest : null,
		quick: most(
			runsOf(s).filter((a) => a.distance >= 3000 && a.moving > 0),
			(a) => a.distance / a.moving
		),
		early: clock?.earliest ?? null,
		late: clock?.latest ?? null
	};
}

/**
 * The three big records as mountains to show in 3D: only when they're three different hilly
 * routes with a position. Otherwise the extremes are shown as a list.
 */
export function threePeaks(s: StravaStats): [far: Activity, long: Activity, high: Activity] | null {
	const r = recordsOf(s);
	if (!r?.high) return null;
	const three: [Activity, Activity, Activity] = [r.far, r.long, r.high];
	const ok = new Set(three.map((a) => a.id)).size === 3;
	return ok && three.every((a) => a.route?.center && isHilly(a)) ? three : null;
}

/**
 * How many different areas the routes are in. Town names would overcount: one long run can
 * pass three villages. So routes within 30 km of each other are the same area.
 */
export function areasOf(s: StravaStats): number {
	const seen: [lat: number, lon: number][] = [];
	for (const a of s.activities) {
		const c = a.route?.center;
		if (!c) continue;
		const near = seen.some(([lat, lon]) => {
			const x = (c[1] - lon) * Math.cos((lat * Math.PI) / 180);
			return Math.hypot(x, c[0] - lat) * 111.2 < 30;
		});
		if (!near) seen.push([c[0], c[1]]);
	}
	return seen.length;
}

/** Something to measure a year of climbing against, the tallest that fits at least once. */
const HEIGHTS = [
	{ name: 'Everest', many: 'Everests', height: 8849 },
	{ name: 'Mount Fuji', many: 'Mount Fujis', height: 3776 },
	{ name: 'Burj Khalifa', many: 'Burj Khalifas', height: 828 }
];
export const heightFor = (climb: number) => HEIGHTS.find((h) => climb >= h.height) ?? null;
