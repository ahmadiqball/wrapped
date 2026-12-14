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

const route = (
	id: string,
	color: string,
	w: number,
	opacity: number,
	source = 'routes'
): LayerSpecification => ({
	id,
	type: 'line',
	source,
	layout: round,
	paint: { 'line-color': color, 'line-width': w, 'line-opacity': opacity }
});

/**
 * Routes are clean solid lines, no glow: [width, opacity] of a dark edge that lifts them off the
 * map, then of the line. Many routes are a little see-through, so busy streets come out brighter.
 */
export const ink = {
	many: [
		[8, 0.25],
		[4.5, 0.72]
	],
	one: [
		[15, 0.5],
		[9, 1]
	],
	small: [
		[10, 0.5],
		[6, 1]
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
	const [edge, line] = ink.many;
	layers.push(
		route('faint', '#ffffff', 4, 0.45, 'others'),
		route('route-edge', '#0b0b0d', ...edge),
		route('route-line', '#ff5a14', ...line)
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
