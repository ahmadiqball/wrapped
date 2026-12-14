/* eslint-disable */
// @ts-nocheck
// Writes activities.csv: a made-up year of training around Barcelona. Deterministic.
// Run: node generate.mjs (and then routes.mjs, if the activities changed)
import { writeFileSync } from 'node:fs';
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + rnd() * (b - a);
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HEAD = [
	'Activity ID',
	'Activity Date',
	'Activity Name',
	'Activity Type',
	'Activity Description',
	'Elapsed Time',
	'Distance',
	'Max Heart Rate',
	'Relative Effort',
	'Commute',
	'Activity Private Note',
	'Activity Gear',
	'Filename',
	'Athlete Weight',
	'Bike Weight',
	'Elapsed Time',
	'Moving Time',
	'Distance',
	'Max Speed',
	'Average Speed',
	'Elevation Gain',
	'Tag'
];
/** Marked as races, the way Strava's own "Tag" column does it. */
const RACES = ['First marathon!!', 'Quick 10', 'Collserola 17K'];
const rows = [];
let id = 9000001;
function add(y, m, d, h, min, name, type, km, secs, climb, manual = false) {
	const t = new Date(Date.UTC(y, m, d, h, min, Math.floor(between(0, 59))));
	const h12 = t.getUTCHours() % 12 || 12;
	const date = `${M[t.getUTCMonth()]} ${t.getUTCDate()}, ${t.getUTCFullYear()}, ${h12}:${String(t.getUTCMinutes()).padStart(2, '0')}:${String(t.getUTCSeconds()).padStart(2, '0')} ${t.getUTCHours() < 12 ? 'AM' : 'PM'}`;
	const el = Math.round(secs * 1.06);
	const i = id++;
	rows.push([
		t.getTime(),
		[
			i,
			date,
			name,
			type,
			'',
			el,
			km.toFixed(2),
			'',
			'',
			'false',
			'',
			'',
			manual ? '' : `activities/${i}.gpx.gz`,
			'',
			'',
			el.toFixed(1),
			Math.round(secs).toFixed(1),
			(km * 1000).toFixed(1),
			'',
			km ? ((km * 1000) / secs).toFixed(3) : '',
			climb ? climb.toFixed(1) : '',
			RACES.includes(name) ? 'running|race' : ''
		]
	]);
}
const pace = (km, perKm) => km * perKm * between(0.95, 1.06);
// How much training each month gets: a race in October, a quiet rainy January.
const load = [0.45, 0.6, 0.8, 0.75, 0.9, 0.7, 1, 1.15, 1.35, 0.95, 0.5, 0.3];
for (let m = 0; m < 12; m++) {
	const last = m === 11 ? 13 : new Date(Date.UTC(2026, m + 1, 0)).getUTCDate();
	for (let d = 1; d <= last; d++) {
		if (m === 9 && d === 11) continue; // race day, below
		const wd = (new Date(Date.UTC(2026, m, d)).getUTCDay() + 6) % 7;
		const go = (p) => rnd() < p * load[m];
		if (wd === 1 && go(0.8)) {
			const km = between(6, 9);
			add(2026, m, d, 5, between(10, 50), 'Morning Run', 'Run', km, pace(km, 345), between(20, 70));
		}
		if (wd === 3 && go(0.75)) {
			const km = between(7, 11);
			add(
				2026,
				m,
				d,
				5,
				between(5, 45),
				'Tempo before work',
				'Run',
				km,
				pace(km, 318),
				between(20, 80)
			);
		}
		if (wd === 4 && go(0.3))
			add(
				2026,
				m,
				d,
				18,
				between(0, 40),
				'Gym',
				'Weight Training',
				0,
				between(2400, 3600),
				0,
				true
			);
		if (wd === 5 && go(0.5)) {
			const km = between(35, 80);
			add(
				2026,
				m,
				d,
				6,
				between(0, 40),
				'Saturday Ride',
				'Ride',
				km,
				pace(km, 138),
				between(250, 900)
			);
		}
		if (wd === 6 && go(0.85)) {
			const km = between(11, 18) + 10 * Math.max(0, load[m] - 0.9);
			add(2026, m, d, 5, between(0, 30), 'Long Run', 'Run', km, pace(km, 360), between(60, 190));
		}
		if (wd === 2 && go(0.12)) {
			const km = between(1, 1.8);
			add(2026, m, d, 18, between(0, 30), 'Pool, easy', 'Swim', km, km * 1400, 0);
		}
	}
}
// Trail runs in the hills behind the city, some evenings, and a week by the sea in August.
for (const [m, d, km, up] of [
	[0, 25, 9, 310],
	[2, 14, 12, 460],
	[3, 18, 14, 520],
	[4, 16, 11, 380],
	[5, 6, 16, 690],
	[6, 11, 13, 450],
	[8, 5, 17, 720],
	[10, 14, 10, 340]
])
	add(
		2026,
		m,
		d,
		7,
		between(0, 50),
		m === 8 ? 'Collserola 17K' : 'Collserola trails',
		'Trail Run',
		km,
		pace(km, 450),
		up
	);
for (const [m, d] of [
	[1, 11],
	[2, 25],
	[4, 6],
	[5, 17],
	[6, 22],
	[8, 16],
	[9, 28],
	[10, 25]
]) {
	const km = between(5, 8);
	add(2026, m, d, 19, between(0, 59), 'Evening Run', 'Run', km, pace(km, 340), between(15, 50));
}
for (const d of [11, 13, 14, 16]) {
	const km = between(6, 10);
	add(2026, 7, d, 8, between(0, 50), 'La Concha before breakfast', 'Run', km, pace(km, 350), 60);
}
add(2026, 9, 4, 10, 12, 'Quick 10', 'Run', 10.06, 2716, 35);
add(2026, 9, 11, 8, 32, 'First marathon!!', 'Run', 42.41, 15127, 214);
add(2026, 5, 20, 6, 10, 'Sunrise on the ridge', 'Hike', 14.2, 19800, 1180);
// The year before: fewer runs, starting in spring.
for (let m = 2; m < 12; m++)
	for (let d = 3; d < 28; d += 6) {
		const km = between(5, 11);
		add(2025, m, d, 6, between(0, 50), 'Morning Run', 'Run', km, pace(km, 370), between(15, 60));
	}
rows.sort((a, b) => a[0] - b[0]);
const q = (v) => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
writeFileSync(
	new URL('./activities.csv', import.meta.url),
	[HEAD, ...rows.map((r) => r[1])].map((r) => r.map(q).join(',')).join('\n') + '\n'
);
