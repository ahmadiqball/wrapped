/** The two public map services, with no key or account. See the README for their terms. */
export const PLANET = 'https://tiles.openfreemap.org/planet';
export const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
export const HEIGHTS = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

/** Printed small on every card that shows a map; the licences ask for it. */
export const MAP_CREDIT = 'OpenFreeMap © OpenMapTiles, data from OpenStreetMap';
export const TERRAIN_CREDIT = `${MAP_CREDIT}. Terrain: NOAA, USGS via Mapzen`;
