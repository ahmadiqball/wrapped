/** Drawing runs by their climbs: a 3D wall along the route, or a mountain ridge. */
import { topRuns } from '../facts';
import type { Profile } from '../routes';
import type { Activity, StravaStats } from '../types';
import type { Box } from './draw';
import type { Fact } from './fact';
import { clockTime, km, metres } from './format';

const spread = (xs: number[]) => {
	const low = xs.reduce((a, b) => Math.min(a, b));
	const high = xs.reduce((a, b) => Math.max(a, b));
	return { low, high, size: high - low };
};

/** Without heights the wall is simply low and level. */
const pathOf = (a: Activity): Profile =>
	a.profile ?? a.route?.points.map(([x, y]) => [x, y, 0]) ?? [];

export interface Panel {
	wall: string;
	top: string;
	color: string;
}

/** The route seen from the side, standing on a wall as high as the ground under it. */
export function ribbon(a: Activity, box: Box): Panel[] {
	const path = pathOf(a);
	if (path.length < 2) return [];
	const heights = spread(path.map((p) => p[2]));
	// Steeper than real, but still lower for a flat run than for a mountain.
	const tall = Math.min(0.42, 0.27 * Math.sqrt(heights.size / 900));

	function seenFrom(turn: number) {
		const cos = Math.cos(turn);
		const sin = Math.sin(turn);
		const flat = path.map(([x, y]) => [x * cos - y * sin, (x * sin + y * cos) * 0.5]);
		const wide = spread(flat.map((p) => p[0])).size || 1;
		const points = flat.map(([x, y], i) => {
			const high = heights.size ? (path[i][2] - heights.low) / heights.size : 0;
			return { x, floor: y, top: y - (0.05 + high * tall) * wide, high };
		});
		const xs = spread(points.map((p) => p.x));
		const ys = spread(points.flatMap((p) => [p.floor, p.top]));
		const scale = Math.min(box.w / (xs.size || 1), box.h / (ys.size || 1));
		// Best where the summit stands well above the rest of the outline, nearer the middle than
		// the edge, and the route is seen from its long side. Doesn't depend on the box, so a race looks the same on its card and its sticker.
		const outline = Array.from({ length: 30 }, () => Infinity);
		for (const p of points) {
			const k = Math.min(29, Math.floor(((p.x - xs.low) / (xs.size || 1)) * 30));
			outline[k] = Math.min(outline[k], p.top);
		}
		const seen = outline.filter((y) => y < Infinity);
		const rise = seen.reduce((sum, y) => sum + y, 0) / seen.length - ys.low;
		const off = Math.abs(outline.indexOf(ys.low) / 29 - 0.5);
		const shape = Math.min(2, xs.size / (ys.size || 1)) / 2;
		return { points, xs, ys, scale, score: rise * (1 - off) * shape ** 3 };
	}
	const { points, xs, ys, scale } = Array.from({ length: 24 }, (_, i) =>
		seenFrom((i * Math.PI) / 12)
	).reduce((best, view) => (view.score > best.score ? view : best));

	const left = box.x + (box.w - xs.size * scale) / 2;
	const up = box.y + box.h - ys.size * scale;
	const X = (n: number) => (left + (n - xs.low) * scale).toFixed(1);
	const Y = (n: number) => (up + (n - ys.low) * scale).toFixed(1);
	return points
		.slice(1)
		.map((b, i) => [points[i], b] as const)
		.sort(([a, b], [c, d]) => a.floor + b.floor - c.floor - d.floor)
		.map(([a, b]) => {
			const high = (a.high + b.high) / 2;
			const dx = Math.abs(b.x - a.x);
			const facing = dx / (Math.hypot(dx, b.floor - a.floor) || 1);
			const light = 0.35 * facing + 0.65 * high;
			return {
				wall: `M${X(a.x)} ${Y(a.floor)}V${Y(a.top)}L${X(b.x)} ${Y(b.top)}V${Y(b.floor)}Z`,
				top: `M${X(a.x)} ${Y(a.top)}L${X(b.x)} ${Y(b.top)}`,
				color: `rgb(${Math.round(120 + 135 * light)} ${Math.round(30 + 80 * light)} ${Math.round(8 + 38 * light)})`
			};
		});
}

export interface Ridge {
	run: Activity;
	line: string;
	/** Where its foot is, for the words under it. */
	base: number;
}

/** One ridge in front of the other across the full width, the highest at the back. */
export function ridges(runs: Activity[], width: number, top: number, bottom: number): Ridge[] {
	const list = runs
		.filter((a) => a.profile)
		.map((run) => ({ run, heights: run.profile!.map((p) => p[2]) }))
		.map((r) => ({ ...r, ...spread(r.heights) }))
		.sort((a, b) => b.size - a.size);
	if (!list.length) return [];
	// A flat year stays low: nothing under 300 m counts as a mountain.
	const most = Math.max(300, list[0].size);
	const step = (bottom - top) / (list.length + 0.75);
	return list.map(({ run, heights, low }, i) => {
		const base = top + step * (i + 1.75);
		const tallest = step * (i ? 1.55 : 1.75);
		const y = (h: number) => base - ((h - low) / (most || 1)) ** 0.75 * tallest;
		const line = heights
			.map((h, k) => `${((k / (heights.length - 1)) * width).toFixed(1)} ${y(h).toFixed(1)}`)
			.join('L');
		return { run, line, base };
	});
}

/** The words both race cards share. */
export function raceWords(stats: StravaStats): { title: string; facts: Fact[] } {
	const { list, races } = topRuns(stats.activities);
	const runs = stats.activities.filter((a) => a.sport === 'run');
	const top = (of: (a: Activity) => number) => runs.reduce((n, a) => Math.max(n, of(a)), 0);
	const climb = top((a) => a.climb);
	const long = runs.reduce((b, a) => (a.moving > b.moving ? a : b));
	const n = list.length;
	const what = races
		? races === 1
			? 'Race'
			: n < races || n === 3
				? `Top ${n} races`
				: `${n} races`
		: n === 1
			? 'Longest run'
			: `${n} longest runs`;
	return {
		title: `${what} of ${stats.year}`,
		facts: [
			...stats.bests.map((b) => ({
				label: `Best ${b.id === 'half' ? 'half' : b.id === 'full' ? 'marathon' : b.name}`,
				value: clockTime(b.seconds)
			})),
			{ label: 'Longest run', value: km(top((a) => a.distance)), first: true },
			{ label: 'Longest time', value: finish(long) },
			...(climb >= 20 ? [{ label: 'Highest climb', value: metres(climb) }] : [])
		]
	};
}

/** What a race result says: stops included. */
export const finish = (a: Activity) => clockTime(a.elapsed || a.moving);
