import { recordsOf } from '../facts';
import type { Activity, StravaStats } from '../types';
import { clockTime, km, metres, pace, sport, startOf } from './format';

/** Up to six records of the year, each with the activity that set it. */
export function recordRows(s: StravaStats): { label: string; value: string; a: Activity }[] {
	const r = recordsOf(s);
	if (!r) return [];
	const one = sport(r.far.sport).one;
	return [
		{ label: `Longest ${one}`, value: km(r.far.distance), a: r.far },
		{ label: 'Longest time', value: clockTime(r.long.moving), a: r.long },
		...(r.high ? [{ label: 'Biggest climb', value: metres(r.high.climb), a: r.high }] : []),
		...(r.quick ? [{ label: 'Quickest pace', value: pace(r.quick), a: r.quick }] : []),
		...(r.early ? [{ label: `Earliest ${one}`, value: startOf(r.early), a: r.early }] : []),
		...(r.late ? [{ label: `Latest ${one}`, value: startOf(r.late), a: r.late }] : [])
	];
}
