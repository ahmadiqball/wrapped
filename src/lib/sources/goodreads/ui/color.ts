/** Small colour helpers for cover-coloured backdrops. Colours are '#rrggbb'. */

type RGB = [number, number, number];

export function parseHex(hex: string): RGB {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex([r, g, b]: RGB): string {
	return '#' + [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
}

/** `a` moved toward `b` by `t` (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
	const [x, y] = [parseHex(a), parseHex(b)];
	return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as RGB);
}

/** HSV-style saturation, 0–1. */
export function saturation([r, g, b]: RGB): number {
	const max = Math.max(r, g, b);
	return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
}

/** '#rrggbb' + alpha → 'rgb(r g b / a)'. */
export function alpha(hex: string, a: number): string {
	const [r, g, b] = parseHex(hex);
	return `rgb(${r} ${g} ${b} / ${a})`;
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
	const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
	const [r, g, b] = parseHex(hex).map(lin);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
