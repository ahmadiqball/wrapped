/* eslint-disable */
// @ts-nocheck
// Writes routes.txt: a made-up route for each 2026 activity in activities.csv, following real
// streets and trails (OpenStreetMap data, read from a few OpenFreeMap tiles). Nobody ran these.
// One line per activity: id, then latitude,longitude pairs. Run: node routes.mjs (needs internet)
import { readFileSync, writeFileSync } from 'node:fs';
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import Papa from 'papaparse';

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + rnd() * (b - a);
const RAD = Math.PI / 180;
const metres = (a, b) => Math.hypot((b[1] - a[1]) * Math.cos(a[0] * RAD), b[0] - a[0]) * 111195;

const { tiles } = await (await fetch('https://tiles.openfreemap.org/planet')).json();
const STREETS = ['primary', 'secondary', 'tertiary', 'minor', 'path', 'track'];

/** Streets around a spot as a graph: points 10 m apart, joined where streets meet. */
async function graph([lat, lon], z, reach, classes) {
	const n = 2 ** z;
	const cx = Math.floor(((lon + 180) / 360) * n);
	const cy = Math.floor(((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * n);
	const grid = z > 12 ? 11 : 45;
	const cos = Math.cos(lat * RAD);
	const key = (p) =>
		`${Math.round((p[0] * 111195) / grid)},${Math.round((p[1] * 111195 * cos) / grid)}`;
	const nodes = new Map();
	const node = (p) => {
		const k = key(p);
		if (!nodes.has(k)) nodes.set(k, { k, at: p, to: new Set() });
		return nodes.get(k);
	};
	for (let x = cx - reach; x <= cx + reach; x++)
		for (let y = cy - reach; y <= cy + reach; y++) {
			const url = tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y);
			const layer = new VectorTile(new PbfReader(await (await fetch(url)).arrayBuffer())).layers
				.transportation;
			for (let i = 0; i < (layer?.length ?? 0); i++) {
				const f = layer.feature(i);
				if (!classes.includes(f.properties.class) || f.properties.brunnel === 'tunnel') continue;
				const g = f.toGeoJSON(x, y, z).geometry;
				for (const line of g.type === 'MultiLineString' ? g.coordinates : [g.coordinates]) {
					let last = null;
					for (let j = 1; j < line.length; j++) {
						const a = [line[j - 1][1], line[j - 1][0]];
						const b = [line[j][1], line[j][0]];
						const steps = Math.max(1, Math.ceil(metres(a, b) / (grid * 0.8)));
						for (let s = 0; s <= steps; s++) {
							const p = node([
								a[0] + ((b[0] - a[0]) * s) / steps,
								a[1] + ((b[1] - a[1]) * s) / steps
							]);
							if (last && last !== p) {
								last.to.add(p);
								p.to.add(last);
							}
							last = p;
						}
					}
				}
			}
		}
	// Only the biggest connected piece is useful.
	let best = [];
	const seen = new Set();
	for (const start of nodes.values()) {
		if (seen.has(start)) continue;
		const piece = [start];
		seen.add(start);
		for (let i = 0; i < piece.length; i++)
			for (const p of piece[i].to) if (!seen.has(p)) (seen.add(p), piece.push(p));
		if (piece.length > best.length) best = piece;
	}
	console.log(z, lat, lon, best.length, 'points');
	return best;
}

const nearest = (g, p) => g.reduce((a, b) => (metres(b.at, p) < metres(a.at, p) ? b : a));

/** Shortest way between two points, avoiding ground already covered. */
function way(from, to, used) {
	const cost = new Map([[from, 0]]);
	const prev = new Map();
	const heap = [[0, from]];
	const swap = (i, j) => ([heap[i], heap[j]] = [heap[j], heap[i]]);
	while (heap.length) {
		const [, at] = heap[0];
		const end = heap.pop();
		if (heap.length) {
			heap[0] = end;
			for (let i = 0; ;) {
				let m = i;
				for (const c of [2 * i + 1, 2 * i + 2])
					if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
				if (m === i) break;
				swap(i, m);
				i = m;
			}
		}
		if (at === to) break;
		for (const p of at.to) {
			const c = cost.get(at) + metres(at.at, p.at) * (used.has(p) ? 4 : 1);
			if (c >= (cost.get(p) ?? Infinity)) continue;
			cost.set(p, c);
			prev.set(p, at);
			heap.push([c + metres(p.at, to.at), p]);
			for (let i = heap.length - 1; i && heap[(i - 1) >> 1][0] > heap[i][0]; i = (i - 1) >> 1)
				swap(i, (i - 1) >> 1);
		}
	}
	const out = [];
	for (let p = to; p && p !== from; p = prev.get(p)) out.push(p);
	return out.reverse();
}

/** A loop of about `km` from a spot, heading off in some direction. */
function loop(g, home, km, heading) {
	const start = nearest(g, home);
	let r = (km * 1000) / 2 / Math.PI / 1.35;
	let best = null;
	for (let attempt = 0; attempt < 6; attempt++) {
		const c = [
			start.at[0] + (Math.cos(heading) * r) / 111195,
			start.at[1] + (Math.sin(heading) * r) / 111195 / Math.cos(start.at[0] * RAD)
		];
		const used = new Set();
		const path = [start];
		for (const turn of [0.28, 0.5, 0.75, 1]) {
			const t = heading + Math.PI + turn * 2 * Math.PI;
			const stop =
				turn === 1
					? start
					: nearest(g, [
							c[0] + (Math.cos(t) * r) / 111195,
							c[1] + (Math.sin(t) * r) / 111195 / Math.cos(c[0] * RAD)
						]);
			for (const p of way(path[path.length - 1], stop, used)) (path.push(p), used.add(p));
		}
		const length = path.reduce((t, p, i) => (i ? t + metres(path[i - 1].at, p.at) : 0), 0);
		const off = Math.abs(length - km * 1000);
		if (!best || off < best.off) best = { off, path: path.map((p) => p.at) };
		r *= (km * 1000) / length;
	}
	return best.path;
}

/** Round off the 10 m steps, then keep only points that matter. */
function tidy(path, tolerance) {
	const p = path.map((_, i) => {
		const near = path.slice(Math.max(0, i - 2), i + 3);
		return [0, 1].map((d) => near.reduce((t, q) => t + q[d], 0) / near.length);
	});
	const keep = new Set([0, p.length - 1]);
	const stack = [[0, p.length - 1]];
	while (stack.length) {
		const [a, b] = stack.pop();
		let far = [0, 0];
		const len = metres(p[a], p[b]) || 1;
		for (let i = a + 1; i < b; i++) {
			const u = metres(p[a], p[i]);
			const v = metres(p[b], p[i]);
			const s = (u + v + len) / 2;
			const d = (2 * Math.sqrt(Math.max(0, s * (s - u) * (s - v) * (s - len)))) / len;
			const away = len < 30 ? u : d;
			if (away > far[0]) far = [away, i];
		}
		if (far[0] > tolerance) (keep.add(far[1]), stack.push([a, far[1]], [far[1], b]));
	}
	return [...keep].sort((a, b) => a - b).map((i) => p[i]);
}

const HOME = [41.3955, 2.1665]; // Eixample, the middle of the city
const city = await graph(HOME, 14, 3, STREETS);
const hills = await graph([41.4265, 2.105], 14, 2, ['path', 'track']);
const far = await graph(HOME, 11, 1, ['primary', 'secondary', 'tertiary']);
const ridge = await graph([41.605, 1.811], 14, 1, ['path', 'track']);
const sea = await graph([43.316, -1.985], 14, 1, STREETS);
const race = await graph([39.47, -0.365], 14, 3, ['primary', 'secondary', 'tertiary']);
const STARTS = [HOME, HOME, HOME, [41.3885, 2.1985], [41.414, 2.1745], [41.375, 2.1495]];

const rows = Papa.parse(readFileSync(new URL('./activities.csv', import.meta.url), 'utf8')).data;
const lines = [];
for (const r of rows.slice(1)) {
	const [id, date, name, type] = r;
	const km = Number(r[6]);
	if (!date?.includes('2026') || !km || type === 'Swim') continue;
	const turn = between(0, 2 * Math.PI);
	let path;
	if (type === 'Ride') path = loop(far, HOME, km, between(3.6, 6.8));
	else if (type === 'Trail Run') path = loop(hills, [41.419, 2.105], km, turn);
	else if (type === 'Hike') path = loop(ridge, [41.593, 1.837], km, 5.4);
	else if (name.startsWith('La Concha')) path = loop(sea, [43.3165, -1.982], km, turn);
	else if (name.includes('marathon')) path = loop(race, [39.459, -0.353], km, 5.6);
	else path = loop(city, STARTS[Math.floor(rnd() * STARTS.length)], km, turn);
	// GPS is never perfect: shift each recording by a couple of metres.
	const [dy, dx] = [between(-3, 3) / 111195, between(-3, 3) / 83000];
	lines.push(
		[
			id,
			...tidy(path, type === 'Ride' ? 25 : 6).map(
				([a, b]) => `${(a + dy).toFixed(5)},${(b + dx).toFixed(5)}`
			)
		].join(' ')
	);
}
writeFileSync(new URL('./routes.txt', import.meta.url), lines.join('\n') + '\n');
console.log(lines.length, 'routes');
