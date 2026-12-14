/**
 * A playful persona from the year's numbers. Each has a test that scores how far past its
 * threshold the person is (1 = just made it); the highest score wins, and someone who passes
 * none is The Regular. `why` always quotes the number behind it. The scales show where the
 * person sits between two ends, so the card says something even when the name is a close call.
 */
import type { StravaStats } from './types';
import { areasOf, byType, distanceOf, isHilly, most, movingOf, runsOf, startMinute } from './facts';

export interface Persona {
	id: string;
	name: string;
	why: string;
}

export interface Scale {
	from: string;
	to: string;
	/** 0 = all the way at `from`, 1 = at `to`. */
	at: number;
}

const whole = (n: number) => Math.round(n).toLocaleString('en-US');
const percent = (n: number) => `${Math.round(n * 100)}%`;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function shares(s: StravaStats) {
	const n = Math.max(1, s.count);
	const starts = s.activities.map(startMinute);
	const share = (test: (m: number, i: number) => boolean) => starts.filter(test).length / n;
	const weekday = (i: number) => {
		const day = new Date(`${s.activities[i].start.slice(0, 10)}T00:00:00Z`).getUTCDay();
		return day >= 1 && day <= 5;
	};
	const outside = s.activities.filter((a) => a.distance > 0);
	const km = distanceOf(outside) / 1000;
	return {
		morning: share((m) => m >= 240 && m < 480),
		night: share((m) => m >= 1200 || m < 240),
		afterWork: share((m, i) => m >= 960 && m < 1200 && weekday(i)),
		beforeNoon: share((m) => m >= 240 && m < 720),
		weekend: (s.weekdays[5] + s.weekdays[6]) / n,
		hilly: movingOf(outside.filter(isHilly)) / Math.max(1, movingOf(outside)),
		perKm: km ? s.climb / km : 0
	};
}

/** Best first. Never empty. */
export function personas(s: StravaStats): Persona[] {
	const found: (Persona & { score: number })[] = [];
	const add = (score: number, p: Persona) => {
		if (score >= 1) found.push({ ...p, score });
	};
	const is = shares(s);
	const types = byType(s);
	const longest = most(s.activities, (a) => a.moving);
	const road = runsOf(s).filter((a) => !isHilly(a) && a.distance >= 3000);

	if (s.count >= 5) {
		if (s.climb >= 3000) {
			add(is.perKm / 20, {
				id: 'mountain-goat',
				name: 'The Mountain Goat',
				why: `${whole(is.perKm)} m up for every km. Flat is not your thing.`
			});
		}
		add(is.morning / 0.45, {
			id: 'early-bird',
			name: 'The Early Bird',
			why: `${percent(is.morning)} of your activities started before 8 am.`
		});
		add(is.night / 0.3, {
			id: 'night-owl',
			name: 'The Night Owl',
			why: `${percent(is.night)} of your activities started after 8 pm.`
		});
		add(is.afterWork / 0.45, {
			id: 'after-hours',
			name: 'The After-Hours Athlete',
			why: `${percent(is.afterWork)} of your activities were on a weekday between 4 and 8 pm.`
		});
		add(is.weekend / 0.55, {
			id: 'weekend-warrior',
			name: 'The Weekend Warrior',
			why: `${percent(is.weekend)} of your activities were on a Saturday or Sunday.`
		});
		if (types.length >= 5) {
			add((types.length / 6) * (types[0].count / s.count < 0.7 ? 1 : 0.6), {
				id: 'all-rounder',
				name: 'The All-Rounder',
				why: `${types.length} different sports in one year. Why pick one?`
			});
		}
		add(s.activeDays / 200, {
			id: 'machine',
			name: 'The Machine',
			why: `${s.activeDays} active days. Rest days are for other people.`
		});
	}
	if (longest) {
		add(longest.moving / 3600 / 8, {
			id: 'long-hauler',
			name: 'The Long Hauler',
			why: `${Math.floor(longest.moving / 3600)} hours in one go. You don't do short.`
		});
	}
	if (road.length >= 10) {
		const speed = distanceOf(road) / movingOf(road); // m/s
		add(speed / (1000 / 300), {
			id: 'speedster',
			name: 'The Speedster',
			why: `${road.length} road runs, all together faster than 5:00 a km.`
		});
	}
	const areas = areasOf(s);
	if (areas >= 6) {
		add(areas / 6, {
			id: 'explorer',
			name: 'The Explorer',
			why: `Routes in ${areas} different parts of the map. You pack your shoes first.`
		});
	}
	if (s.last && s.last.distance > 50_000) {
		// Capped: a half-empty first year on Strava shouldn't beat everything else.
		add(Math.min(1.3, s.distance / s.last.distance / 2), {
			id: 'comeback',
			name: 'The Level-Up',
			why: `${(s.distance / s.last.distance).toFixed(1)} times as far as in ${s.last.year}.`
		});
	}

	found.sort((a, b) => b.score - a.score);
	if (found.length) return found.map(({ id, name, why }) => ({ id, name, why }));
	return [
		{
			id: 'regular',
			name: 'The Regular',
			why: `${s.count} ${s.count === 1 ? 'activity' : 'activities'}, a bit of everything. Steady does it.`
		}
	];
}

export function scales(s: StravaStats): Scale[] {
	const is = shares(s);
	const types = byType(s);
	const average = s.count ? s.moving / s.count / 3600 : 0;
	return [
		{ from: 'Morning', to: 'Evening', at: 1 - is.beforeNoon },
		{ from: 'Weekday', to: 'Weekend', at: is.weekend },
		{ from: 'Flat', to: 'Mountain', at: is.hilly },
		// 20 minutes to 3 hours, on a log scale: that's where nearly everyone sits.
		{ from: 'Short', to: 'Long', at: clamp(Math.log(average * 3 || 1) / Math.log(9)) },
		{ from: 'One sport', to: 'Many', at: clamp((types.length - 1) / 8) }
	];
}
