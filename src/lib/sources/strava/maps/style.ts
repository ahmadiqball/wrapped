/** The two map looks: a night city with 3D buildings, and dark green 3D mountains. */
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { GLYPHS, HEIGHTS, PLANET } from './tiles';

export type Look = 'city' | 'hills';
export type Line = [lng: number, lat: number][];

export const lines = (paths: Line[]) => ({
	type: 'FeatureCollection' as const,
	features: paths.map((coordinates) => ({
		type: 'Feature' as const,
		properties: {},
		geometry: { type: 'LineString' as const, coordinates }
	}))
});

type Expr = ['interpolate', ['exponential', number], ['zoom'], ...number[]];
/** Width at zoom 11 and at zoom 16. */
const width = (a: number, b: number) =>
	['interpolate', ['exponential', 1.5], ['zoom'], 11, a, 16, b] as unknown as Expr & number;

const round = { 'line-cap': 'round', 'line-join': 'round' } as const;

const road = (
	id: string,
	classes: string[],
	color: string,
	a: number,
	b: number
): LayerSpecification => ({
	id,
	type: 'line',
	source: 'osm',
	'source-layer': 'transportation',
	filter: ['in', ['get', 'class'], ['literal', classes]],
	layout: round,
	paint: { 'line-color': color, 'line-width': width(a, b) }
});

const glow = (
	id: string,
	color: string,
	w: number,
	blur: number,
	opacity: number,
	source = 'routes'
): LayerSpecification => ({
	id,
	type: 'line',
	source,
	layout: round,
	paint: { 'line-color': color, 'line-width': w, 'line-blur': blur, 'line-opacity': opacity }
});

/** Many routes: each faint, so streets you return to burn brighter. One: strong, or less so on a small map. */
export const heat = {
	many: [
		[34, 30, 0.2],
		[11, 4, 0.42],
		[4, 0.6, 0.5]
	],
	one: [
		[60, 50, 0.5],
		[20, 5, 0.9],
		[8, 1, 1]
	],
	small: [
		[30, 24, 0.45],
		[11, 3, 0.9],
		[5, 0.8, 1]
	]
} as const;

export function styleFor(look: Look): StyleSpecification {
	const hills = look === 'hills';
	const heights = {
		type: 'raster-dem' as const,
		tiles: [HEIGHTS],
		encoding: 'terrarium' as const,
		tileSize: 256,
		maxzoom: 13
	};
	const layers: LayerSpecification[] = [
		{
			id: 'land',
			type: 'background',
			paint: { 'background-color': hills ? '#2c4136' : '#0f1116' }
		},
		{
			id: 'green',
			type: 'fill',
			source: 'osm',
			'source-layer': 'landcover',
			filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]],
			paint: { 'fill-color': hills ? '#33523f' : '#14231c', 'fill-opacity': 0.8 }
		}
	];
	if (hills) {
		layers.push({
			id: 'shade',
			type: 'hillshade',
			source: 'shade-heights',
			paint: {
				'hillshade-exaggeration': 0.75,
				'hillshade-shadow-color': '#05070a',
				'hillshade-highlight-color': '#a8b8a0',
				'hillshade-accent-color': '#10180f'
			}
		});
	}
	layers.push(
		{
			id: 'water',
			type: 'fill',
			source: 'osm',
			'source-layer': 'water',
			paint: { 'fill-color': '#17324a' }
		},
		{
			id: 'river',
			type: 'line',
			source: 'osm',
			'source-layer': 'waterway',
			paint: { 'line-color': '#17324a', 'line-width': width(1, 6) }
		},
		road(
			'small-roads',
			['minor', 'service', 'track', 'path'],
			hills ? '#ffffff22' : '#2a2e38',
			0.6,
			9
		),
		road('roads', ['tertiary', 'secondary'], hills ? '#ffffff33' : '#3b404d', 1.4, 16),
		road('big-roads', ['primary', 'trunk', 'motorway'], hills ? '#ffffff44' : '#545a69', 2.4, 22)
	);
	if (!hills) {
		layers.push({
			id: 'buildings',
			type: 'fill-extrusion',
			source: 'osm',
			'source-layer': 'building',
			minzoom: 13,
			paint: {
				'fill-extrusion-color': [
					'interpolate',
					['linear'],
					['coalesce', ['get', 'render_height'], 5],
					0,
					'#2b313e',
					30,
					'#5a6379',
					80,
					'#97a2bd'
				],
				// Twice as tall as real, or a low-rise city looks flat from up here.
				'fill-extrusion-height': ['*', 2, ['coalesce', ['get', 'render_height'], 5]],
				'fill-extrusion-opacity': 0.9
			}
		});
	}
	const [far, mid, core] = heat.many;
	layers.push(
		glow('faint', '#ffffff', 4, 1, 0.45, 'others'),
		glow('heat-far', '#fc4c02', ...far),
		glow('heat-mid', '#fc4c02', ...mid),
		glow('heat-core', '#ffd2b5', ...core)
	);
	layers.push({
		id: 'names',
		type: 'symbol',
		source: 'osm',
		'source-layer': hills ? 'mountain_peak' : 'place',
		filter: hills
			? ['>=', ['to-number', ['get', 'ele'], 0], 300]
			: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'village', 'neighbourhood']]],
		layout: {
			'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
			'text-font': ['Noto Sans Bold'],
			'text-size': hills ? 26 : 25,
			'text-padding': hills ? 60 : 46,
			...(hills
				? { 'text-offset': [0, -1] as [number, number] }
				: { 'text-transform': 'uppercase' as const, 'text-letter-spacing': 0.12 })
		},
		paint: {
			'text-color': hills ? '#ffffff' : '#c3cad8',
			'text-halo-color': hills ? '#000000aa' : '#0f1116',
			'text-halo-width': 2.2,
			'text-opacity': hills ? 1 : 0.85
		}
	});

	return {
		version: 8,
		glyphs: GLYPHS,
		sources: {
			osm: { type: 'vector', url: PLANET },
			routes: { type: 'geojson', data: lines([]) },
			others: { type: 'geojson', data: lines([]) },
			...(hills ? { heights, 'shade-heights': heights } : {})
		},
		...(hills ? { terrain: { source: 'heights', exaggeration: 2.1 } } : {}),
		sky: {
			'sky-color': '#0b0b0d',
			'horizon-color': hills ? '#5b3a3a' : '#2b2030',
			'fog-color': hills ? '#241c22' : '#0f1116',
			'sky-horizon-blend': 0.7,
			'horizon-fog-blend': 0.6,
			'fog-ground-blend': 0.55
		},
		layers
	};
}
