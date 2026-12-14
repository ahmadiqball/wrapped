/** Quickest 5 km, 10 km, half and full marathon: anywhere inside a run, like Strava's best efforts. */
import { apart, type LatLon } from './routes';
import type { Activity } from './types';

export const DISTANCES = [
	{ id: '5k', name: '5K', metres: 5000 },
	{ id: '10k', name: '10K', metres: 10_000 },
	{ id: 'half', name: 'Half marathon', metres: 21_097.5 },
	{ id: 'full', name: 'Marathon', metres: 42_195 }
] as const;
export type DistanceId = (typeof DISTANCES)[number]['id'];
/** Seconds per distance, stops included; only distances the run covered. */
export type Efforts = Partial<Record<DistanceId, number>>;

/** Nobody runs this fast (m/s): the GPS jumped, so that step isn't counted as distance. */
const TOO_FAST = 9;

/** `distance` is what Strava says the run measured; raw GPS points wobble and add up to a bit more. */
export function effortsOf(track: LatLon[], distance: number): Efforts {
	const points = track.filter((p) => p[2] !== undefined);
	if (points.length < 2) return {};
	const times = points.map((p) => p[2]!);
	const along = [0];
	for (let i = 1; i < points.length; i++) {
		const step = apart(points[i - 1], points[i]);
		const real = step <= TOO_FAST * Math.max(1, times[i] - times[i - 1]);
		along.push(along[i - 1] + (real ? step : 0));
	}
	const total = along[along.length - 1];
	if (!total) return {};
	const scale = Math.min(1.05, distance / total);

	const out: Efforts = {};
	for (const { id, metres } of DISTANCES) {
		const need = metres / scale;
		let best = Infinity;
		for (let a = 0, b = 0; b < points.length; b++) {
			while (along[b] - along[a + 1] >= need) a++;
			const covered = along[b] - along[a];
			// Points don't fall exactly on the distance, so take the matching share of the time.
			if (covered >= need) best = Math.min(best, ((times[b] - times[a]) * need) / covered);
		}
		if (best < Infinity) out[id] = Math.round(best);
	}
	return out;
}

export interface Best {
	id: DistanceId;
	name: string;
	seconds: number;
	run: Activity;
}

/** A recording's own effort, or the whole run's time when it was about this long. */
function timeOf(a: Activity, id: DistanceId, metres: number): number {
	const whole = a.distance >= metres && a.distance < metres * 1.08 ? a.moving : 0;
	return a.efforts?.[id] ?? (whole || Infinity);
}

/** The year's best time for each distance it covered; `list` is one year of activities. */
export function bestsOf(list: Activity[]): Best[] {
	const runs = list.filter((a) => a.sport === 'run');
	return DISTANCES.flatMap(({ id, name, metres }) => {
		const [best] = runs
			.map((run) => ({ run, seconds: timeOf(run, id, metres) }))
			.filter((t) => t.seconds < Infinity)
			.sort((a, b) => a.seconds - b.seconds);
		return best ? [{ id, name, ...best }] : [];
	});
}
