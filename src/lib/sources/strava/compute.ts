/** Activities → one year's stats. Pure, and works on the parsed export alone. */
import { bestsOf } from './best';
import type { Activity, LastYear, Sport, SportTotal, StravaStats } from './types';

const DAY = 86_400_000;
const dayNumber = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Index of the largest value (the first on a tie), or null when all are zero. */
function argmax(xs: number[]): number | null {
	const max = Math.max(0, ...xs);
	return max > 0 ? xs.indexOf(max) : null;
}

/** The activity with the most of something; null when none has any. */
function most(list: Activity[], of: (a: Activity) => number): Activity | null {
	const best = list.reduce<Activity | null>((b, a) => (!b || of(a) > of(b) ? a : b), null);
	return best && of(best) > 0 ? best : null;
}

/**
 * A match or a gym session goes round and round one spot: drawn, it's a tangle, not a route.
 * Those never get a position (see routes.ts), unlike a kayak trip. Laps on a track don't
 * either, but they make a clear shape, so runs, rides, walks, hikes and swims keep theirs.
 */
function withoutTangle(a: Activity): Activity {
	const tangle = a.sport === 'gym' || (a.sport === 'other' && !a.route?.center);
	return a.route && tangle ? { ...a, route: null } : a;
}

/** Years with activities, newest first. */
export function readYears(all: Activity[]): number[] {
	return [...new Set(all.map((a) => Number(a.start.slice(0, 4))))].sort((a, b) => b - a);
}

function lastYear(all: Activity[], year: number): LastYear | null {
	const list = all.filter((a) => a.start.startsWith(`${year}-`));
	if (!list.length) return null;
	const days = Array.from({ length: 366 }, () => 0);
	for (const a of list) days[dayNumber(a.start) - dayNumber(`${year}-01-01`)] += a.distance;
	return {
		year,
		count: list.length,
		distance: sum(list.map((a) => a.distance)),
		climb: sum(list.map((a) => a.climb)),
		days
	};
}

export function compute(all: Activity[], year: number): StravaStats {
	const list = all
		.filter((a) => a.start.startsWith(`${year}-`))
		.map(withoutTangle)
		.sort((a, b) => a.start.localeCompare(b.start));

	const months = Array.from({ length: 12 }, () => 0);
	const weekdays = Array.from({ length: 7 }, () => 0);
	const hours = Array.from({ length: 24 }, () => 0);
	const bySport = new Map<Sport, SportTotal>();
	for (const a of list) {
		months[Number(a.start.slice(5, 7)) - 1] += a.moving;
		weekdays[(new Date(`${a.start.slice(0, 10)}T00:00:00Z`).getUTCDay() + 6) % 7]++;
		hours[Number(a.start.slice(11, 13))]++;
		const t = bySport.get(a.sport) ?? { sport: a.sport, count: 0, distance: 0, moving: 0 };
		t.count++;
		t.distance += a.distance;
		t.moving += a.moving;
		bySport.set(a.sport, t);
	}

	const days = [...new Set(list.map((a) => a.start.slice(0, 10)))];
	let streak: StravaStats['streak'] = null;
	for (let i = 0; i < days.length;) {
		let j = i;
		while (j + 1 < days.length && dayNumber(days[j + 1]) - dayNumber(days[j]) === 1) j++;
		const length = j - i + 1;
		if (length >= 2 && length > (streak?.days ?? 0)) {
			streak = { days: length, start: days[i], end: days[j] };
		}
		i = j + 1;
	}

	return {
		year,
		count: list.length,
		distance: sum(list.map((a) => a.distance)),
		moving: sum(list.map((a) => a.moving)),
		climb: sum(list.map((a) => a.climb)),
		activities: list,
		sports: [...bySport.values()].sort((a, b) => b.count - a.count || b.moving - a.moving),
		months,
		busiestMonth: argmax(months),
		weekdays,
		busiestWeekday: argmax(weekdays),
		hours,
		activeDays: days.length,
		streak,
		longest: most(list, (a) => a.distance),
		highest: most(list, (a) => a.climb),
		last: lastYear(all, year - 1),
		bests: bestsOf(list),
		places: [],
		maps: {}
	};
}
