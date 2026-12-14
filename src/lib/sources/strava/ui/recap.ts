/**
 * What the recap card and the route stickers show: one sport only, so the routes and the numbers
 * under them belong together. That's the sport with the most routes; runs and trail runs are one.
 */
import type { Activity, Sport, StravaStats } from '../types';
import { compute } from '../compute';
import { most } from '../facts';
import type { Fact } from './fact';
import { clockTime, hours, km, metres, MONTHS, sport } from './format';

/** More than this would turn to dust at card size. */
const MOST = 160;

export interface Recap {
	/** Longest first. */
	routes: Activity[];
	title: string;
	line: string;
	facts: Fact[];
	distance: number;
	climb: number;
}

export function recapOf(all: StravaStats): Recap {
	const counts = new Map<Sport, number>();
	for (const a of all.activities) if (a.route) counts.set(a.sport, (counts.get(a.sport) ?? 0) + 1);
	const main = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'run';
	const stats = compute(
		all.activities.filter((a) => a.sport === main),
		all.year
	);

	const drawn = stats.activities.filter((a) => a.route).sort((a, b) => b.distance - a.distance);
	const { one, many } = sport(main);
	const longest = most(stats.activities, (a) => a.moving);
	const list: (Fact | false | null | undefined)[] = [
		stats.distance > 0 && { label: 'Distance', value: km(stats.distance) },
		{ label: 'Moving', value: hours(stats.moving) },
		stats.climb >= 100 && { label: 'Climbed', value: metres(stats.climb) },
		stats.streak && { label: 'Longest streak', value: `${stats.streak.days} days` },
		stats.longest && { label: `Longest ${one}`, value: km(stats.longest.distance) },
		stats.distance > 0 && { label: `Average ${one}`, value: km(stats.distance / stats.count) },
		stats.busiestMonth !== null && { label: 'Biggest month', value: MONTHS[stats.busiestMonth] },
		longest && { label: 'Longest time', value: clockTime(longest.moving) }
	];

	const days = `${stats.activeDays} days`;
	return {
		routes: drawn.slice(0, MOST),
		title: `${stats.count} ${many} in ${stats.year}`,
		line:
			drawn.length > MOST
				? `On ${days}. The ${MOST} longest are drawn`
				: drawn.length < stats.count
					? `On ${days}, ${drawn.length} with a route`
					: `On ${days}`,
		facts: list.filter((f): f is Fact => !!f),
		distance: stats.distance,
		climb: stats.climb
	};
}
