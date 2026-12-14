/**
 * Recorded files (GPX, TCX, FIT, gzipped or not) → simplified routes for drawing.
 *
 * Privacy: most people start and finish at home, so a route that knows where it is has both
 * ends cut off. One too small to survive that cut (track laps, a football match) is kept
 * whole as a bare shape, with no position at all, so it can't be placed on a map.
 */
import { gunzipSync, strFromU8 } from 'fflate';

/** `seconds` is clock time and `height` metres above sea level, when the recording has them. */
export type LatLon = [lat: number, lon: number, seconds?: number, height?: number];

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
export const apart = (a: LatLon, b: LatLon) => Math.hypot(...offset(a, b));

const valid = ([lat, lon]: LatLon) =>
	Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

function fix(lat: number, lon: number, seconds: number, height = NaN): LatLon {
	const time = seconds > 0 ? seconds : undefined;
	if (height > -500 && height < 9000) return [lat, lon, time, height];
	return time ? [lat, lon, time] : [lat, lon];
}

/** The first `<time>` (GPX) or `<Time>` (TCX) in a piece of XML, in seconds; NaN without one. */
const timeIn = (xml: string) => Date.parse(/<time>([^<]+)/i.exec(xml)?.[1] ?? '') / 1000;

/** The first `<ele>` (GPX) or `<AltitudeMeters>` (TCX) in a piece of XML; NaN without one. */
const heightIn = (xml: string) => {
	const m = /<(?:ele|AltitudeMeters)>([^<]+)/.exec(xml);
	return m ? Number(m[1]) : NaN;
};

function readGpx(text: string): LatLon[] {
	const out: LatLon[] = [];
	const tags = [...text.matchAll(/<trkpt\b[^>]*>/g)];
	for (const [i, { 0: tag, index }] of tags.entries()) {
		const lat = /\blat="([^"]+)"/.exec(tag);
		const lon = /\blon="([^"]+)"/.exec(tag);
		const inside = text.slice(index + tag.length, tags[i + 1]?.index);
		if (lat && lon) out.push(fix(Number(lat[1]), Number(lon[1]), timeIn(inside), heightIn(inside)));
	}
	return out;
}

function readTcx(text: string): LatLon[] {
	// Each point starts with its time, if it has one.
	const pair =
		/(?:<Time>([^<]+)<\/Time>\s*)?<Position>\s*<LatitudeDegrees>([^<]+)<\/LatitudeDegrees>\s*<LongitudeDegrees>([^<]+)<\/LongitudeDegrees>(?:\s*<\/Position>\s*<AltitudeMeters>([^<]+))?/g;
	return [...text.matchAll(pair)].map((m) =>
		fix(Number(m[2]), Number(m[3]), Date.parse(m[1] ?? '') / 1000, Number(m[4] ?? NaN))
	);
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
		time: number;
		height: number;
		/** The finer 4-byte height, which newer watches write instead of the 2-byte one. */
		fine: boolean;
	}
	let clock = 0;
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
				lon: -1,
				time: -1,
				height: -1,
				fine: false
			};
			const fields = bytes[at + 4];
			at += 5;
			for (let i = 0; i < fields; i++, at += 3) {
				if (bytes[at] === 0 && bytes[at + 1] === 4) layout.lat = layout.size;
				if (bytes[at] === 1 && bytes[at + 1] === 4) layout.lon = layout.size;
				if (bytes[at] === 253 && bytes[at + 1] === 4) layout.time = layout.size;
				const fine = bytes[at] === 78 && bytes[at + 1] === 4;
				if (fine || (bytes[at] === 2 && bytes[at + 1] === 2 && !layout.fine)) {
					layout.height = layout.size;
					layout.fine = fine;
				}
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
		if (at + layout.size > end) break;
		if (layout.time >= 0) clock = view.getUint32(at + layout.time, layout.little);
		// A compressed header carries only the last 5 bits of the time, counting on from before.
		else if (compressed) clock += ((header & 31) - (clock & 31) + 32) % 32;
		if (layout.record && layout.lat >= 0 && layout.lon >= 0) {
			const lat = view.getInt32(at + layout.lat, layout.little);
			const lon = view.getInt32(at + layout.lon, layout.little);
			// Stored as fifths of a metre above -500 m; an empty one comes out far too high.
			const height =
				layout.height < 0
					? NaN
					: (layout.fine
							? view.getUint32(at + layout.height, layout.little)
							: view.getUint16(at + layout.height, layout.little)) /
							5 -
						500;
			if (lat !== INVALID && lon !== INVALID)
				out.push(fix(lat * DEGREES, lon * DEGREES, clock, height));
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

/** 200 to 400 m, different per activity, so many cuts don't draw a circle around home. */
const cutOf = (id: string) =>
	200 + ([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % 200);

/** A route with its climbs: points evenly spaced along the way, in metres like `Route`'s. */
export type Profile = [x: number, y: number, height: number][];

/** Null without heights, or when nothing is left once both ends are hidden. */
export function profileOf(id: string, raw: LatLon[], count = 240): Profile | null {
	const track = hideEnds(dropJumps(raw), cutOf(id)).filter((p) => p[3] !== undefined);
	if (track.length < 30) return null;
	const middle: LatLon = [middleOf(track.map((p) => p[0])), middleOf(track.map((p) => p[1]))];
	const along = [0];
	for (let i = 1; i < track.length; i++) along.push(along[i - 1] + apart(track[i - 1], track[i]));
	const total = along[along.length - 1];
	if (!total) return null;
	// Watches wobble by a few metres, so each height is the average of the stretch around it.
	const reach = total / count;
	const out: Profile = [];
	for (let i = 0, at = 0, from = 0, to = 0; i <= count; i++) {
		const here = (i / count) * total;
		while (at < track.length - 1 && along[at] < here) at++;
		while (along[from] < here - reach) from++;
		while (to < track.length && along[to] <= here + reach) to++;
		const near = to > from ? track.slice(from, to) : [track[at]];
		const height = near.reduce((sum, p) => sum + p[3]!, 0) / near.length;
		const [x, y] = offset(middle, track[at]);
		out.push([Math.round(x), Math.round(y), Math.round(height)]);
	}
	return out;
}

/** Smallest thing worth drawing: below this it's GPS noise around one spot. */
const SMALLEST = 25;

/** Tracks by activity id → drawable routes and shapes. */
export function toRoutes(tracks: Map<string, LatLon[]>): Map<string, Route> {
	const out = new Map<string, Route>();
	for (const [id, raw] of tracks) {
		const track = dropJumps(raw);
		if (track.length < 10) continue;
		const cut = hideEnds(track, cutOf(id));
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
