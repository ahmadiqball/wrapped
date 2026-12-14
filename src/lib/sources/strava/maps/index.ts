/**
 * Adds real maps to the stats: first the towns, then one picture per map card. Everything here
 * is optional. Whatever fails (no connection, no WebGL) is skipped and its card draws the
 * route as a plain glowing line instead.
 */
import { most, quickRun, recordsOf, isHilly, threePeaks } from '../facts';
import { toLngLat } from '../routes';
import type { Activity, MapId, Place, StravaStats } from '../types';
import { findPlaces } from './places';
import type { Camera, Shot } from './camera';
import type { Line } from './style';

const onMap = (list: Activity[]) => list.filter((a) => a.route?.center);
const lineOf = (a: Activity): Line => (a.route ? toLngLat(a.route) : []);
const km = 1 / 111.2; // degrees of latitude

export const activitiesIn = (s: StravaStats, p: Place) => {
	const ids = new Set(p.ids);
	return s.activities.filter((a) => ids.has(a.id));
};

/** The square km most routes pass through, and how far the rest usually spread from it. */
export function busiestSpot(paths: Line[]): { at: [number, number]; spread: number } | null {
	if (!paths.length) return null;
	const cells = new Map<string, { n: number; x: number; y: number; points: number }>();
	for (const path of paths) {
		const seen = new Set<string>();
		for (const [lng, lat] of path) {
			const key = `${Math.round(lng / (2 * km))}/${Math.round(lat / (2 * km))}`;
			const cell = cells.get(key) ?? { n: 0, x: 0, y: 0, points: 0 };
			if (!seen.has(key)) cell.n++;
			seen.add(key);
			cell.x += lng;
			cell.y += lat;
			cell.points++;
			cells.set(key, cell);
		}
	}
	const best = [...cells.values()].reduce((a, b) =>
		b.n > a.n || (b.n === a.n && b.points > a.points) ? b : a
	);
	const at: [number, number] = [best.x / best.points, best.y / best.points];
	const away = paths
		.flat()
		.map(([x, y]) => Math.hypot((x - at[0]) * Math.cos((y * Math.PI) / 180), y - at[1]) / km)
		.sort((a, b) => a - b);
	return { at, spread: away[Math.floor(away.length / 2)] };
}

const FULL = { top: 330, bottom: 620, left: 60, right: 60 };

/** One route on its own map: mountains when it's hilly, else the 3D city. */
function solo(a: Activity, bearing: number): Shot {
	const line = lineOf(a);
	return isHilly(a)
		? {
				look: 'hills',
				routes: [line],
				strong: true,
				names: true,
				fit: line,
				zoomBy: 0.02,
				pitch: 60,
				bearing,
				padding: FULL
			}
		: {
				look: 'city',
				routes: [line],
				strong: true,
				names: true,
				fit: line,
				zoomBy: 0.2,
				pitch: 60,
				bearing,
				padding: { top: 330, bottom: 800, left: 130, right: 130 }
			};
}

/** A wide strip with the route on the right, leaving room for words on the left. */
function strip(
	paths: Line[],
	hilly: boolean,
	strong: boolean | 'thin',
	first: boolean,
	bearing: number
): Shot {
	const look = hilly ? 'hills' : 'city';
	return {
		look,
		routes: paths,
		strong,
		lift: 1.8,
		height: first ? 500 : 420,
		pitch: hilly ? 56 : 52,
		bearing,
		fit: crowd(paths),
		padding: { top: first ? 170 : 80, bottom: 50, left: 420, right: 70 }
	};
}
export const STRIPS = [0, 440, 810];

/** The middle of many routes, without the ends that run far out of town. */
function crowd(paths: Line[]): Line {
	const spot = busiestSpot(paths);
	if (!spot || paths.length < 4) return paths.flat();
	const away = ([x, y]: Line[number]) =>
		Math.hypot((x - spot.at[0]) * Math.cos((y * Math.PI) / 180), y - spot.at[1]) / km;
	return paths.flat().filter((p) => away(p) <= Math.max(1.5, spot.spread * 1.6));
}

/** Routes of a place near its busiest spot, so one faraway route doesn't shrink the rest. */
function core(paths: Line[], reach: number): Line[] {
	const spot = busiestSpot(paths);
	if (!spot) return [];
	const near = paths.filter((p) =>
		p.some(([x, y]) => Math.hypot(x - spot.at[0], y - spot.at[1]) < reach * km)
	);
	return near.length ? near : paths;
}

async function plan(s: StravaStats, cam: Camera) {
	const { stack, toJpeg } = await import('./camera');
	const jobs: { id: MapId; draw: () => Promise<string> }[] = [];
	const add = (id: MapId, draw: () => Promise<HTMLCanvasElement>) =>
		jobs.push({ id, draw: async () => toJpeg(await draw()) });

	const placed = onMap(s.activities);
	const all = placed.map(lineOf);
	const home = s.places[0] ? activitiesIn(s, s.places[0]).map(lineOf) : all;
	const spot = busiestSpot(home);
	if (!spot) return jobs;

	// Cyclists cover far more ground than runners, so step back for them.
	const zoom = spot.spread > 12 ? 12.6 : spot.spread > 6 ? 13.6 : 14.75;
	add('city', () =>
		cam.take({
			look: 'city',
			routes: home,
			names: true,
			center: spot.at,
			zoom,
			pitch: 62,
			bearing: -24,
			padding: { top: 260, bottom: 420, left: 0, right: 0 }
		})
	);

	const wide = { look: 'hills' as const, lift: 1.8, center: spot.at, pitch: 58, bearing: 0 };
	if (s.busiestMonth !== null) {
		const key = `${s.year}-${String(s.busiestMonth + 1).padStart(2, '0')}`;
		const hot = placed.filter((a) => a.start.startsWith(key));
		if (hot.length) {
			const paths = core(hot.map(lineOf), 15);
			add('month', () =>
				cam.take({
					...wide,
					center: undefined,
					routes: paths,
					others: placed.filter((a) => !a.start.startsWith(key)).map(lineOf),
					names: true,
					namesAbove: 880,
					fit: paths.flat(),
					padding: { top: 230, bottom: 1040, left: 70, right: 70 }
				})
			);
		}
	}
	const far = recordsOf(s)?.far;
	const longest = far?.route?.center ? far : null;
	if (longest) add('longest', () => cam.take(solo(longest, 20)));
	if (s.highest?.route?.center && s.highest.id !== longest?.id) {
		const a = s.highest;
		add('highest', () => cam.take(solo(a, 150)));
	}
	const quick = quickRun(s);
	if (quick?.run.route?.center) add('fastest', () => cam.take(solo(quick.run, 35)));

	if (s.places.length >= 2) {
		add('places', async () => {
			const shots = [];
			for (const [i, p] of s.places.slice(0, 3).entries()) {
				const list = activitiesIn(s, p);
				const hilly = list.filter(isHilly).length > list.length / 2;
				const canvas = await cam.take(
					strip(
						core(list.map(lineOf), hilly ? 8 : 5),
						hilly,
						list.length < 3 && 'thin',
						i === 0,
						[-24, 10, -30][i]
					)
				);
				shots.push({ canvas, top: STRIPS[i] });
			}
			return stack(shots);
		});
	}
	const three = threePeaks(s);
	if (three) {
		add('records', async () => {
			const shots = [];
			for (const [i, a] of three.entries()) {
				const canvas = await cam.take(
					strip([lineOf(a)], isHilly(a), 'thin', i === 0, [20, 200, 150][i])
				);
				shots.push({ canvas, top: STRIPS[i] });
			}
			return stack(shots);
		});
	}
	// Scenery only, behind the list of records.
	if (!three)
		add('plain', () =>
			cam.take({
				...wide,
				routes: [],
				zoom: 12.2,
				bearing: -18,
				padding: { top: 0, bottom: 0, left: 0, right: 0 }
			})
		);
	return jobs;
}

export async function drawMaps(
	s: StravaStats,
	onProgress?: (done: number, total: number, partial: StravaStats) => void
): Promise<StravaStats> {
	if (!most(onMap(s.activities), (a) => a.distance)) return s;
	let out = s;
	if (!out.places.length) {
		const places = await findPlaces(s.activities).catch((err: unknown) => {
			console.warn('[places]', err);
			return [];
		});
		out = { ...out, places };
	}
	const { createCamera } = await import('./camera');
	const cam = createCamera();
	try {
		const jobs = (await plan(out, cam)).filter((j) => !out.maps[j.id]);
		let done = 0;
		onProgress?.(0, jobs.length, out);
		for (const job of jobs) {
			try {
				out = { ...out, maps: { ...out.maps, [job.id]: await job.draw() } };
			} catch (err) {
				console.warn(`[map] ${job.id}`, err);
				// Without WebGL every picture would fail the same way.
				if (err instanceof Error && /webgl/i.test(err.message)) break;
			}
			onProgress?.(++done, jobs.length, out);
		}
	} finally {
		cam.close();
	}
	return out;
}
