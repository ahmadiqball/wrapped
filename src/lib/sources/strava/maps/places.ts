/**
 * Names for where the routes were: reads towns out of the same map tiles the pictures use,
 * so no separate lookup service sees anything. A tile covers about 20 km, so the service
 * learns the area, never the route.
 */
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { toLngLat, type LatLon } from '../routes';
import type { Activity, Place } from '../types';
import { PLANET } from './tiles';

export interface Town {
	name: string;
	at: LatLon;
	/** How far its name reaches, in km: a big city claims routes a village next door wouldn't. */
	pull: number;
}

const Z = 11;
const N = 2 ** Z;
/** Beyond this many km from the nearest town, a route has no place. */
const TOO_FAR = 30;

const tileX = (lon: number) => ((lon + 180) / 360) * N;
const tileY = (lat: number) =>
	((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N;

function kmApart([aLat, aLon]: LatLon, [bLat, bLon]: LatLon): number {
	const perDegree = 111.2;
	const x = (bLon - aLon) * perDegree * Math.cos((((aLat + bLat) / 2) * Math.PI) / 180);
	return Math.hypot(x, (bLat - aLat) * perDegree);
}

/** The town whose name fits a spot best: nearest, with bigger places reaching further. */
export function nearestTown(spot: LatLon, towns: Town[]): string | null {
	let best: { name: string; score: number } | null = null;
	for (const t of towns) {
		const km = kmApart(spot, t.at);
		if (km > TOO_FAR) continue;
		const score = km / t.pull;
		if (!best || score < best.score) best = { name: t.name, score };
	}
	return best?.name ?? null;
}

function pullOf(kind: string, rank: number): number {
	if (kind === 'town') return 3;
	if (rank <= 4) return 12;
	return rank <= 8 ? 8 : 4;
}

async function townsIn(template: string, x: number, y: number): Promise<Town[]> {
	const url = template
		.replace('{z}', String(Z))
		.replace('{x}', String(x))
		.replace('{y}', String(y));
	const res = await fetch(url);
	if (!res.ok) return [];
	const layer = new VectorTile(new PbfReader(await res.arrayBuffer())).layers.place;
	const out: Town[] = [];
	for (let i = 0; i < (layer?.length ?? 0); i++) {
		const f = layer.feature(i);
		const p = f.properties;
		if (p.class !== 'city' && p.class !== 'town') continue;
		const name = p['name:latin'] || p['name:en'] || p.name;
		const shape = f.toGeoJSON(x, y, Z).geometry;
		if (!name || shape.type !== 'Point') continue;
		const [lon, lat] = shape.coordinates;
		out.push({ name: String(name), at: [lat, lon], pull: pullOf(p.class, Number(p.rank) || 99) });
	}
	return out;
}

export async function findPlaces(activities: Activity[]): Promise<Place[]> {
	// Where it starts (after the hidden part) says more than its middle: a long ride from the
	// city has its middle in some village on the way.
	const spots = activities.flatMap((a) => {
		const start = a.route && toLngLat(a.route)[0];
		return start ? [{ id: a.id, at: [start[1], start[0]] as LatLon }] : [];
	});
	if (!spots.length) return [];
	const { tiles } = (await (await fetch(PLANET)).json()) as { tiles: string[] };

	// The tile under each route and its neighbours, so a town just over the edge still counts.
	const wanted = new Set<string>();
	for (const { at } of spots) {
		const x = tileX(at[1]);
		const y = tileY(at[0]);
		for (const dx of [-0.5, 0.5]) {
			for (const dy of [-0.5, 0.5]) wanted.add(`${Math.floor(x + dx)}/${Math.floor(y + dy)}`);
		}
	}
	const found = await Promise.all(
		[...wanted].map((key) => {
			const [x, y] = key.split('/').map(Number);
			return townsIn(tiles[0], x, y).catch(() => []);
		})
	);
	const towns = found.flat();

	const places = new Map<string, Place>();
	for (const { id, at } of spots) {
		const name = nearestTown(at, towns);
		if (!name) continue;
		const p = places.get(name) ?? { name, ids: [] };
		p.ids.push(id);
		places.set(name, p);
	}
	return [...places.values()].sort((a, b) => b.ids.length - a.ids.length);
}
