import type { Activity, Sport } from '../types';

export const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const two = (n: number) => String(n).padStart(2, '0');

export const whole = (n: number) => Math.round(n).toLocaleString('en-US');

/** 805542 → "806 km"; short distances keep a decimal. */
export function km(metres: number): string {
	const n = metres / 1000;
	return `${n >= 100 ? whole(n) : n.toFixed(1)} km`;
}

export function hours(seconds: number): string {
	const h = seconds / 3600;
	return `${h >= 10 ? whole(h) : h.toFixed(1)} h`;
}

export const metres = (n: number) => `${whole(n)} m`;

/** 3849 → "1:04:09", 1863 → "31:03". */
export function clockTime(seconds: number): string {
	const t = Math.round(seconds);
	const h = Math.floor(t / 3600);
	const m = Math.floor((t % 3600) / 60);
	return h ? `${h}:${two(m)}:${two(t % 60)}` : `${m}:${two(t % 60)}`;
}

/** Seconds per km → "6:24 /km". */
export function pace(a: Activity): string {
	return `${clockTime(a.moving / (a.distance / 1000))} /km`;
}

/** Minutes after midnight → "6:49 pm". */
export function timeOfDay(minutes: number): string {
	const h = Math.floor(minutes / 60) % 24;
	return `${h % 12 || 12}:${two(minutes % 60)} ${h < 12 ? 'am' : 'pm'}`;
}

/** The hour starting at `h`: 17 → "5–6 pm", 11 → "11 am–12 pm". */
export function hourWindow(h: number): string {
	const end = (h + 1) % 24;
	const half = (x: number) => (x < 12 ? 'am' : 'pm');
	const name = (x: number) => x % 12 || 12;
	return half(h) === half(end)
		? `${name(h)}–${name(end)} ${half(end)}`
		: `${name(h)} ${half(h)}–${name(end)} ${half(end)}`;
}

/** "2026-06-09T18:49" → "9 June". */
export function dayOf(iso: string, short = false): string {
	const month = MONTHS[Number(iso.slice(5, 7)) - 1];
	return `${Number(iso.slice(8, 10))} ${short ? month.slice(0, 3) : month}`;
}

export const startOf = (a: Activity) =>
	timeOfDay(Number(a.start.slice(11, 13)) * 60 + Number(a.start.slice(14, 16)));

const SPORTS: Record<Sport, { doing: string; one: string; many: string }> = {
	run: { doing: 'Running', one: 'run', many: 'runs' },
	ride: { doing: 'Cycling', one: 'ride', many: 'rides' },
	swim: { doing: 'Swimming', one: 'swim', many: 'swims' },
	walk: { doing: 'Walking', one: 'walk', many: 'walks' },
	hike: { doing: 'Hiking', one: 'hike', many: 'hikes' },
	gym: { doing: 'Gym', one: 'session', many: 'sessions' },
	other: { doing: 'Other', one: 'activity', many: 'activities' }
};
export const sport = (s: Sport) => SPORTS[s];

/** Strava's type names, shorter and friendlier where they need it. */
const TYPES: Record<string, string> = {
	'Football (Soccer)': 'Football',
	'Weight Training': 'Weights',
	Run: 'Running',
	'Trail Run': 'Trail running',
	Ride: 'Cycling',
	Swim: 'Swimming',
	Hike: 'Hiking',
	Walk: 'Walking',
	'Rock Climb': 'Climbing'
};
export const typeName = (t: string) => TYPES[t] ?? t;
