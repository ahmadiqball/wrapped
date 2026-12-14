/**
 * Takes still pictures of real maps. One hidden map per look is kept and moved from shot to
 * shot, so tiles are reused and a phone never holds more than two 3D views at once.
 */
import 'maplibre-gl/dist/maplibre-gl.css';
import { LngLatBounds, Map as GlMap, type PaddingOptions } from 'maplibre-gl';
import { CARD_H, CARD_W } from '#lib/core/canvas.ts';
import { heat, lines, styleFor, type Line, type Look } from './style';

export interface Shot {
	look: Look;
	routes: Line[];
	/** Drawn thin and white behind the others. */
	others?: Line[];
	/** One route burns strong; many glow where they overlap. */
	strong?: boolean | 'thin';
	/** How much taller than real the mountains are. */
	lift?: number;
	names?: boolean;
	/** Names lower than this would sit behind the card's text. */
	namesAbove?: number;
	height?: number;
	pitch: number;
	bearing: number;
	padding: PaddingOptions;
	/** Either fit these points... */
	fit?: Line;
	/** ...nudging the zoom by this much... */
	zoomBy?: number;
	/** ...or look at a spot. */
	center?: [lng: number, lat: number];
	zoom?: number;
}

/** A slow connection shouldn't hold up the wrap: take what's there after this long. */
const PATIENCE = 25_000;

/** Waits until everything on screen is loaded and drawn; a map always says so once it is idle. */
const settled = (map: GlMap) =>
	new Promise<void>((resolve) => {
		const done = () => {
			clearTimeout(timer);
			map.off('idle', done);
			resolve();
		};
		const timer = setTimeout(done, PATIENCE);
		map.on('idle', done);
		map.triggerRepaint();
	});

export function createCamera() {
	const maps = new Map<Look, { map: GlMap; box: HTMLElement }>();

	async function open(look: Look): Promise<{ map: GlMap; box: HTMLElement }> {
		const known = maps.get(look);
		if (known) return known;
		const box = document.createElement('div');
		box.setAttribute('aria-hidden', 'true');
		Object.assign(box.style, {
			position: 'fixed',
			top: '0',
			left: `-${CARD_W * 2}px`,
			width: `${CARD_W}px`,
			height: `${CARD_H}px`,
			pointerEvents: 'none'
		});
		document.body.append(box);
		const map = new GlMap({
			container: box,
			style: styleFor(look),
			interactive: false,
			attributionControl: false, // Printed on the card itself.
			fadeDuration: 0,
			maxPitch: 75,
			pixelRatio: 1,
			canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true }
		});
		map.on('error', (e: { error?: Error }) => console.warn('[map]', e.error?.message));
		const entry = { map, box };
		maps.set(look, entry);
		await new Promise<void>((resolve, reject) => {
			void map.once('style.load', () => resolve());
			setTimeout(() => reject(new Error('The map service did not answer')), PATIENCE);
		});
		return entry;
	}

	async function take(shot: Shot): Promise<HTMLCanvasElement> {
		const { map, box } = await open(shot.look);
		const height = shot.height ?? CARD_H;
		if (box.offsetHeight !== height) {
			box.style.height = `${height}px`;
			map.resize();
		}
		const set = (id: string, paths: Line[]) =>
			map.getSource<import('maplibre-gl').GeoJSONSource>(id)?.setData(lines(paths));
		set('routes', shot.routes);
		set('others', shot.others ?? []);

		const strength = shot.strong === 'thin' ? heat.small : shot.strong ? heat.one : heat.many;
		for (const [i, id] of ['heat-far', 'heat-mid', 'heat-core'].entries()) {
			const [w, blur, opacity] = strength[i];
			map.setPaintProperty(id, 'line-width', w);
			map.setPaintProperty(id, 'line-blur', blur);
			map.setPaintProperty(id, 'line-opacity', opacity);
		}
		map.setLayoutProperty('names', 'visibility', shot.names ? 'visible' : 'none');
		const names = map.getFilter('names');
		if (shot.look === 'hills') {
			map.setTerrain({ source: 'heights', exaggeration: shot.lift ?? 2.1 });
		}

		const { pitch, bearing, padding } = shot;
		if (shot.fit?.length) {
			const box = shot.fit.reduce(
				(b, p) => b.extend(p),
				new LngLatBounds(shot.fit[0], shot.fit[0])
			);
			map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
			const cam = map.cameraForBounds(box, { padding, bearing, maxZoom: 15.5 });
			if (cam) map.jumpTo({ ...cam, pitch, bearing, zoom: (cam.zoom ?? 12) + (shot.zoomBy ?? 0) });
		} else if (shot.center) {
			map.jumpTo({ center: shot.center, zoom: shot.zoom ?? 13, pitch, bearing, padding });
		}
		await settled(map);

		if (shot.names) {
			// Hide names that would be cut off by the edge or sit behind the text. Show every name at
			// once to judge them all, or hiding one lets another take its place.
			const low = shot.namesAbove ?? 1170;
			map.setLayoutProperty('names', 'text-allow-overlap', true);
			await settled(map);
			const hide = new Set<string>();
			for (const f of map.queryRenderedFeatures({ layers: ['names'] })) {
				if (f.geometry.type !== 'Point') continue;
				const p = map.project(f.geometry.coordinates as [number, number]);
				if (p.y > low || p.x < 120 || p.x > CARD_W - 120) hide.add(String(f.properties.name));
			}
			map.setLayoutProperty('names', 'text-allow-overlap', false);
			if (hide.size && names) {
				map.setFilter('names', [
					'all',
					names,
					['!', ['in', ['get', 'name'], ['literal', [...hide]]]]
				] as Parameters<typeof map.setFilter>[1]);
			}
			await settled(map);
		}

		const copy = document.createElement('canvas');
		copy.width = CARD_W;
		copy.height = height;
		copy.getContext('2d')?.drawImage(map.getCanvas(), 0, 0, CARD_W, height);
		if (names) map.setFilter('names', names);
		return copy;
	}

	return {
		take,
		close() {
			for (const { map, box } of maps.values()) {
				map.remove();
				box.remove();
			}
			maps.clear();
		}
	};
}

export type Camera = ReturnType<typeof createCamera>;

/** Stack up to three wide shots into one picture, each melting into the next. */
export function stack(shots: { canvas: HTMLCanvasElement; top: number }[]): HTMLCanvasElement {
	const out = document.createElement('canvas');
	out.width = CARD_W;
	out.height = CARD_H;
	const ctx = out.getContext('2d');
	if (!ctx) return out;
	ctx.fillStyle = '#0b0b0d';
	ctx.fillRect(0, 0, CARD_W, CARD_H);
	for (const [i, { canvas, top }] of shots.entries()) {
		const c = canvas.getContext('2d');
		if (!c) continue;
		const fade = c.createLinearGradient(0, 0, 0, canvas.height);
		fade.addColorStop(0, i ? 'transparent' : '#000');
		fade.addColorStop(0.14, '#000');
		fade.addColorStop(0.8, '#000');
		fade.addColorStop(1, 'transparent');
		c.globalCompositeOperation = 'destination-in';
		c.fillStyle = fade;
		c.fillRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(canvas, 0, top);
	}
	return out;
}

export const toJpeg = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', 0.8);
