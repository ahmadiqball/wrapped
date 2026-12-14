/**
 * Strava account export → activities. Accepts the export ZIP, or just its activities.csv.
 *
 * The CSV's columns aren't publicly documented; this was checked against one real English-language
 * export (December 2026, 104 columns). Quirks handled here:
 * - "Distance" and "Elapsed Time" appear twice: first as shown on the site (km, but metres for
 *   swims), later in metres and seconds. The last one wins.
 * - "Activity Date" looks like "Mar 10, 2024, 6:03:02 PM" and is UTC, so it's turned into this
 *   browser's local time for "time of day" facts.
 * - Watches log a little distance during gym sessions. It isn't travel, so it's dropped.
 * Columns are found by name, so their order and any extra columns don't matter.
 */
import Papa from 'papaparse';
import { unzipSync, strFromU8 } from 'fflate';
import { effortsOf } from './best';
import { profileOf, readTrack, toRoutes, type LatLon } from './routes';
import { topRuns } from './facts';
import type { Activity, Sport } from './types';

export class NotAStravaExport extends Error {
	constructor(
		message = "That doesn't look like a Strava export (no activities.csv with dates and types)."
	) {
		super(message);
		this.name = 'NotAStravaExport';
	}
}

export function sportOf(type: string): Sport {
	const t = type.toLowerCase();
	if (/\brun\b|running/.test(t)) return 'run';
	if (/ride|cycl|velomobile|handcycle/.test(t)) return 'ride';
	if (/swim/.test(t)) return 'swim';
	if (/hike|hiking/.test(t)) return 'hike';
	if (/walk/.test(t)) return 'walk';
	if (/weight|workout|crossfit|yoga|pilates|elliptical|stair|hiit|training/.test(t)) return 'gym';
	return 'other';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "Mar 10, 2024, 6:03:02 PM" or "2024-03-10 18:03:02", read as UTC → local `YYYY-MM-DDTHH:MM`. */
export function localStart(s: string): string | null {
	// Some exports put a narrow no-break space before AM/PM.
	const text = s.replace(/\s+/g, ' ').trim();
	const d = new Date(/(UTC|GMT|Z)$/i.test(text) ? text : `${text} UTC`);
	if (!text || Number.isNaN(d.getTime())) return null;
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "1,234.5" → 1234.5; empty, negative or not a number → 0. */
function num(s: string | undefined): number {
	const n = Number((s ?? '').replace(/,/g, ''));
	return Number.isFinite(n) && n > 0 ? n : 0;
}

export function parseActivities(text: string): Activity[] {
	const { data } = Papa.parse<string[]>(text.replace(/^\ufeff/, ''), { skipEmptyLines: 'greedy' });
	const head = (data[0] ?? []).map((h) => h.trim().toLowerCase());
	const first = (name: string) => head.indexOf(name);
	const last = (name: string) => head.lastIndexOf(name);

	const at = {
		id: first('activity id'),
		date: first('activity date'),
		name: first('activity name'),
		type: first('activity type'),
		file: first('filename'),
		moving: last('moving time'),
		elapsed: last('elapsed time'),
		distance: last('distance'),
		climb: last('elevation gain'),
		race: first('competition'),
		tag: first('tag')
	};
	if (at.date < 0 || at.type < 0) throw new NotAStravaExport();
	const onlyShown = first('distance') === at.distance;

	const out: Activity[] = [];
	for (const r of data.slice(1)) {
		const start = localStart(r[at.date] ?? '');
		const type = r[at.type]?.trim();
		if (!start || !type) continue;
		const sport = sportOf(type);
		const toMetres = onlyShown && sport !== 'swim' ? 1000 : 1;
		out.push({
			id: r[at.id]?.trim() ?? '',
			name: r[at.name]?.trim() || type,
			type,
			sport,
			start,
			distance: sport === 'gym' ? 0 : num(r[at.distance]) * toMetres,
			moving: num(r[at.moving]) || num(r[at.elapsed]),
			elapsed: num(r[at.elapsed]),
			race:
				/\brace\b/i.test(`${r[at.tag] ?? ''} ${r[at.name] ?? ''}`) ||
				/^(true|1(\.0)?)$/i.test(r[at.race] ?? ''),
			climb: num(r[at.climb]),
			file: r[at.file]?.trim() || null,
			route: null
		});
	}
	return out.sort((a, b) => a.start.localeCompare(b.start));
}

export async function parse(file: File): Promise<Activity[]> {
	const bytes = new Uint8Array(await file.arrayBuffer());
	const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
	if (!isZip) return parseActivities(new TextDecoder().decode(bytes));

	let found: Record<string, Uint8Array>;
	try {
		// Skip the photos, videos and account details: only activities and their recordings.
		found = unzipSync(bytes, {
			filter: (f) =>
				/(^|\/)(activities\.csv|activities\/[^/]+\.(gpx|tcx|fit)(\.gz)?)$/i.test(f.name)
		});
	} catch {
		throw new NotAStravaExport("Couldn't open that ZIP file.");
	}
	const csv = Object.keys(found).find((path) => /(^|\/)activities\.csv$/i.test(path));
	if (!csv) throw new NotAStravaExport();
	const activities = parseActivities(strFromU8(found[csv]));

	const root = csv.slice(0, -'activities.csv'.length);
	const tracks = new Map<string, LatLon[]>();
	let pause = performance.now() + 50;
	for (const a of activities) {
		const recording = a.file && found[root + a.file];
		if (recording) {
			const track = readTrack(a.file!, recording);
			tracks.set(a.id, track);
			if (a.sport === 'run') a.efforts = effortsOf(track, a.distance);
		}
		// Years of recordings take a while: let the page breathe.
		if (performance.now() > pause) {
			await new Promise((done) => setTimeout(done));
			pause = performance.now() + 50;
		}
	}
	const routes = toRoutes(tracks);
	const all = activities.map((a) => ({ ...a, route: routes.get(a.id) ?? null }));
	for (const year of new Set(all.map((a) => a.start.slice(0, 4))))
		for (const a of topRuns(all.filter((b) => b.start.startsWith(year))).list)
			a.profile = profileOf(a.id, tracks.get(a.id)!) ?? undefined;
	return all;
}
