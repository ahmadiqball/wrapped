/** Routes as SVG paths. */
import type { Route } from '../routes';
import type { Activity } from '../types';

type Point = [x: number, y: number];

export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

function bounds(points: Point[]) {
	let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
	for (const [x, y] of points) {
		x0 = Math.min(x0, x);
		x1 = Math.max(x1, x);
		y0 = Math.min(y0, y);
		y1 = Math.max(y1, y);
	}
	return { x0, y0, x1, y1 };
}

const path = (points: Point[], k: number, ox: number, oy: number) =>
	'M' + points.map(([x, y]) => `${(x * k + ox).toFixed(1)} ${(y * k + oy).toFixed(1)}`).join('L');

/** Scale one route into a box, centred. `ink` is how long the line comes out, in px. */
export function fit(route: Route, box: Box): { d: string; ink: number } {
	const b = bounds(route.points);
	const k = Math.min(box.w / (b.x1 - b.x0 || 1), box.h / (b.y1 - b.y0 || 1));
	let length = 0;
	for (let i = 1; i < route.points.length; i++) {
		const [ax, ay] = route.points[i - 1];
		const [bx, by] = route.points[i];
		length += Math.hypot(bx - ax, by - ay);
	}
	return {
		d: path(
			route.points,
			k,
			box.x + box.w / 2 - ((b.x0 + b.x1) / 2) * k,
			box.y + box.h / 2 - ((b.y0 + b.y1) / 2) * k
		),
		ink: length * k
	};
}

/** Several placed routes at one scale, as they lie on the ground. */
export function together(list: Activity[], box: Box): string[] {
	const placed = list.flatMap((a) => (a.route?.center ? [a.route] : []));
	if (!placed.length) return [];
	const [lat0, lon0] = placed[0].center!;
	const perLat = 111_195;
	const perLon = perLat * Math.cos((lat0 * Math.PI) / 180);
	const moved = placed.map(({ points, center }) => {
		const dx = (center![1] - lon0) * perLon;
		const dy = (lat0 - center![0]) * perLat;
		return points.map(([x, y]): Point => [x + dx, y + dy]);
	});
	const b = bounds(moved.flat());
	const k = Math.min(box.w / (b.x1 - b.x0 || 1), box.h / (b.y1 - b.y0 || 1));
	const ox = box.x + box.w / 2 - ((b.x0 + b.x1) / 2) * k;
	const oy = box.y + box.h / 2 - ((b.y0 + b.y1) / 2) * k;
	return moved.map((points) => path(points, k, ox, oy));
}

/** Columns for `n` routes that leave the last row as full as possible and cells near square. */
export function columnsFor(n: number, w: number, h: number): number {
	let best = { cols: 1, cost: Infinity };
	for (let cols = 1; cols <= Math.min(n, 16); cols++) {
		const rows = Math.ceil(n / cols);
		const ratio = w / cols / (h / rows);
		const empty = (cols * rows - n) / cols;
		const cost = Math.abs(Math.log(ratio / 1.1)) + empty * 0.35;
		if (cost < best.cost) best = { cols, cost };
	}
	return best.cols;
}

/** Every route in its own cell. Scribbles (a football match) get a finer line than roads. */
export function grid(list: Activity[], box: Box, cols: number, gap: number, stroke: number) {
	const rows = Math.ceil(list.length / cols);
	const w = (box.w - gap * (cols - 1)) / cols;
	const h = (box.h - gap * (rows - 1)) / rows;
	return list.map((a, i) => {
		const row = Math.floor(i / cols);
		const { d, ink } = fit(a.route!, {
			x: box.x + (i % cols) * (w + gap),
			y: box.y + row * (h + gap),
			w,
			h
		});
		const width = Math.max(0.7, Math.min(stroke, stroke * (420 / ink) ** 0.75));
		return { id: a.id, d, width, row };
	});
}
