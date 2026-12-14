/**
 * Recorded files (GPX, TCX, FIT, gzipped or not) → simplified routes for drawing.
 *
 * Privacy: most people start and finish at home, so a route that knows where it is has both
 * ends cut off. One too small to survive that cut (track laps, a football match) is kept
 * whole as a bare shape, with no position at all, so it can't be placed on a map.
 */
import { gunzipSync, strFromU8 } from 'fflate';

export type LatLon = [lat: number, lon: number];

export interface Route {
	/** Metres from the route's own middle: x east, y south (screen directions). */
	points: [x: number, y: number][];
	/** Where that middle is; null for a bare shape (see above). */
	center: LatLon | null;
}

const EARTH = 6_371_000;
const RAD = Math.PI / 180;

/** Flat-earth metres from `from` to `to`; fine at the scale of one activity. */
function offset(from: LatLon, to: LatLon): [number, number] {
	return [
		(to[1] - from[1]) * RAD * EARTH * Math.cos(from[0] * RAD),
		(from[0] - to[0]) * RAD * EARTH
	];
}
const apart = (a: LatLon, b: LatLon) => Math.hypot(...offset(a, b));

const valid = ([lat, lon]: LatLon) =>
	Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

function readGpx(text: string): LatLon[] {
	const out: LatLon[] = [];
	for (const [tag] of text.matchAll(/<trkpt\b[^>]*>/g)) {
		const lat = /\blat="([^"]+)"/.exec(tag);
		const lon = /\blon="([^"]+)"/.exec(tag);
		if (lat && lon) out.push([Number(lat[1]), Number(lon[1])]);
	}
	return out;
}

function readTcx(text: string): LatLon[] {
	const pair =
		/<LatitudeDegrees>([^<]+)<\/LatitudeDegrees>\s*<LongitudeDegrees>([^<]+)<\/LongitudeDegrees>/g;
	return [...text.matchAll(pair)].map((m) => [Number(m[1]), Number(m[2])]);
}

/** FIT is binary: definition messages describe the layout of the data messages that follow. */
function readFit(bytes: Uint8Array): LatLon[] {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const RECORD = 20;
	const INVALID = 0x7fffffff;
	const DEGREES = 180 / 2 ** 31;
	interface Layout {
		record: boolean;
		little: boolean;
		size: number;
		lat: number;
		lon: number;
	}
	const layouts = new Map<number, Layout>();
	const out: LatLon[] = [];
	let at = bytes[0];
	const end = Math.min(bytes.length, at + view.getUint32(4, true));

	while (at < end) {
		const header = bytes[at++];
		const compressed = (header & 0x80) !== 0;
		const local = compressed ? (header >> 5) & 3 : header & 15;

		if (!compressed && header & 0x40) {
			const little = bytes[at + 1] === 0;
			const layout: Layout = {
				record: view.getUint16(at + 2, little) === RECORD,
				little,
				size: 0,
				lat: -1,
				lon: -1
			};
			const fields = bytes[at + 4];
			at += 5;
			for (let i = 0; i < fields; i++, at += 3) {
				if (bytes[at] === 0 && bytes[at + 1] === 4) layout.lat = layout.size;
				if (bytes[at] === 1 && bytes[at + 1] === 4) layout.lon = layout.size;
				layout.size += bytes[at + 1];
			}
			if (header & 0x20) {
				const extra = bytes[at++];
				for (let i = 0; i < extra; i++, at += 3) layout.size += bytes[at + 1];
			}
			layouts.set(local, layout);
			continue;
		}

		const layout = layouts.get(local);
		if (!layout) break; // Damaged: nothing after this can be read.
		if (layout.record && layout.lat >= 0 && layout.lon >= 0 && at + layout.size <= end) {
			const lat = view.getInt32(at + layout.lat, layout.little);
			const lon = view.getInt32(at + layout.lon, layout.little);
			if (lat !== INVALID && lon !== INVALID) out.push([lat * DEGREES, lon * DEGREES]);
		}
		at += layout.size;
	}
	return out;
}

/** Every recorded position in a file; empty when it has none or can't be read. */
export function readTrack(name: string, bytes: Uint8Array): LatLon[] {
	try {
		const data = /\.gz$/i.test(name) ? gunzipSync(bytes) : bytes;
		const kind = /\.(gpx|tcx|fit)(\.gz)?$/i.exec(name)?.[1].toLowerCase();
		const track =
			kind === 'fit'
				? readFit(data)
				: kind === 'gpx'
					? readGpx(strFromU8(data))
					: kind === 'tcx'
						? readTcx(strFromU8(data))
						: [];
		return track.filter(valid);
	} catch {
		return []; // One damaged recording shouldn't cost the whole wrap.
	}
}

/** Cut everything until the track first gets `radius` metres away from each end. */
export function hideEnds(track: LatLon[], radius: number): LatLon[] {
	if (track.length < 2) return [];
	const start = track[0];
	const finish = track[track.length - 1];
	const from = track.findIndex((p) => apart(start, p) > radius);
	let to = track.length - 1;
	while (to >= 0 && apart(finish, track[to]) <= radius) to--;
	return from < 0 || to <= from ? [] : track.slice(from, to + 1);
}

/** Douglas–Peucker: drop points that sit within `tolerance` of the line around them. */
function simplify(points: [number, number][], tolerance: number): [number, number][] {
	const keep = new Uint8Array(points.length);
	keep[0] = keep[points.length - 1] = 1;
	const stack: [number, number][] = [[0, points.length - 1]];
	for (let span = stack.pop(); span; span = stack.pop()) {
		const [a, b] = span;
		const [ax, ay] = points[a];
		const dx = points[b][0] - ax;
		const dy = points[b][1] - ay;
		const length = dx * dx + dy * dy;
		let worst = tolerance;
		let index = -1;
		for (let i = a + 1; i < b; i++) {
			const px = points[i][0] - ax;
			const py = points[i][1] - ay;
			const t = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0;
			const d = Math.hypot(px - t * dx, py - t * dy);
			if (d > worst) {
				worst = d;
				index = i;
			}
		}
		if (index > 0) {
			keep[index] = 1;
			stack.push([a, index], [index, b]);
		}
	}
	return points.filter((_, i) => keep[i]);
}

/**
 * GPS sometimes jumps kilometres away for a moment, mostly in the first seconds or indoors.
 * Split the track at every leap and drop the crumbs; real gaps leave two long pieces.
 */
export function dropJumps(track: LatLon[], leap = 500): LatLon[] {
	const pieces: LatLon[][] = [];
	track.forEach((p, i) => {
		if (!i || apart(track[i - 1], p) > leap) pieces.push([]);
		pieces[pieces.length - 1].push(p);
	});
	if (pieces.length < 2) return track;
	const enough = Math.max(3, track.length * 0.02);
	return pieces.filter((piece) => piece.length >= enough).flat();
}

const middleOf = (xs: number[]) =>
	(xs.reduce((a, b) => Math.min(a, b)) + xs.reduce((a, b) => Math.max(a, b))) / 2;

/** Smallest thing worth drawing: below this it's GPS noise around one spot. */
const SMALLEST = 25;

/** Tracks by activity id → drawable routes and shapes. */
export function toRoutes(tracks: Map<string, LatLon[]>): Map<string, Route> {
	const out = new Map<string, Route>();
	for (const [id, raw] of tracks) {
		const track = dropJumps(raw);
		if (track.length < 10) continue;
		// 200 to 400 m, different per activity, so many cuts don't draw a circle around home.
		const hash = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
		const cut = hideEnds(track, 200 + (hash % 200));
		const placed = cut.length >= 10;
		const shown = placed ? cut : track;

		const middle: LatLon = [middleOf(shown.map((p) => p[0])), middleOf(shown.map((p) => p[1]))];
		const metres = shown.map((p) => offset(middle, p));
		const size = metres.reduce((m, [x, y]) => Math.max(m, Math.abs(x), Math.abs(y)), 0);
		if (size * 2 < SMALLEST) continue;
		const simple = simplify(metres, placed ? Math.max(4, size / 250) : size / 55);
		const round = placed ? Math.round : (n: number) => Math.round(n * 10) / 10;
		out.set(id, {
			points: simple.map(([x, y]) => [round(x), round(y)]),
			center: placed ? middle : null
		});
	}
	return out;
}

/** A placed route as [longitude, latitude] pairs, the order maps want. */
export function toLngLat(route: Route): [lng: number, lat: number][] {
	if (!route.center) return [];
	const [lat, lon] = route.center;
	const perLat = RAD * EARTH;
	const perLon = perLat * Math.cos(lat * RAD);
	return route.points.map(([x, y]) => [lon + x / perLon, lat - y / perLat]);
}
