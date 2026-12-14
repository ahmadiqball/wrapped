import { describe, expect, it } from 'vitest';
import { gzipSync, strToU8, zipSync } from 'fflate';
import {
	dropJumps,
	hideEnds,
	readTrack,
	toLngLat,
	toRoutes,
	type LatLon
} from '#lib/sources/strava/routes.ts';
import { parse } from '#lib/sources/strava/parse.ts';

// Made up, in the middle of the Atlantic: about 5 km east, a point every 11 m or so.
const line: LatLon[] = Array.from({ length: 450 }, (_, i) => [10, -40 + i * 0.0001]);

const gpx = (track: LatLon[]) =>
	`<gpx><trk><trkseg>${track.map(([a, b]) => `<trkpt lat="${a}" lon="${b}"><ele>1</ele></trkpt>`).join('')}</trkseg></trk></gpx>`;

/** A minimal FIT file: one definition, then records of (timestamp, lat, lon). */
function fit(track: LatLon[], little: boolean): Uint8Array {
	const data = 6 + 9 + track.length * 13;
	const bytes = new Uint8Array(14 + data + 2);
	const view = new DataView(bytes.buffer);
	bytes[0] = 14;
	view.setUint32(4, data, true);
	let at = 14;
	bytes.set([0x40, 0, little ? 0 : 1], at);
	view.setUint16(at + 3, 20, little);
	bytes.set([3, 253, 4, 0x86, 0, 4, 0x85, 1, 4, 0x85], at + 5);
	at += 15;
	for (const [lat, lon] of track) {
		view.setInt32(at + 5, Math.round((lat / 180) * 2 ** 31), little);
		view.setInt32(at + 9, Math.round((lon / 180) * 2 ** 31), little);
		at += 13;
	}
	return bytes;
}

describe('Strava recordings', () => {
	it('reads GPX, TCX and FIT, gzipped or not', () => {
		const tcx = `<Position><LatitudeDegrees>10</LatitudeDegrees>\n<LongitudeDegrees>-40</LongitudeDegrees></Position>`;
		expect(readTrack('a.gpx', strToU8(gpx(line)))).toEqual(line);
		expect(readTrack('a.gpx.gz', gzipSync(strToU8(gpx(line))))).toEqual(line);
		expect(readTrack('a.tcx', strToU8(tcx))).toEqual([[10, -40]]);
		for (const little of [true, false]) {
			const track = readTrack('a.fit.gz', gzipSync(fit(line, little)));
			expect(track).toHaveLength(line.length);
			expect(track[449][1]).toBeCloseTo(line[449][1], 5);
		}
	});

	it('skips positions without a fix, and damaged files', () => {
		expect(
			readTrack(
				'a.fit',
				fit(
					[
						[10, -40],
						[180, 180]
					],
					true
				)
			)
		).toHaveLength(1);
		expect(readTrack('a.fit', new Uint8Array([14, 1, 2]))).toEqual([]);
		expect(readTrack('a.gpx.gz', strToU8('not gzip'))).toEqual([]);
	});

	it('hides both ends', () => {
		const cut = hideEnds(line, 300);
		const metres = (n: number) => n * 0.0001 * 111_195 * Math.cos((10 * Math.PI) / 180);
		expect(metres(line.indexOf(cut[0]))).toBeGreaterThan(300);
		expect(metres(449 - line.indexOf(cut[cut.length - 1]))).toBeGreaterThan(300);
		expect(hideEnds(line.slice(0, 20), 300)).toEqual([]);
	});

	it('places a long route without its ends, and keeps a tiny one as a bare shape', () => {
		const routes = toRoutes(
			new Map([
				['1', line],
				['2', line.slice(0, 20)]
			])
		);
		const long = routes.get('1')!;
		expect(long.points).toHaveLength(2); // A straight line needs no more.
		expect(long.points[0][0]).toBeCloseTo(-long.points[1][0], -1);
		expect(long.points[1][0] - long.points[0][0]).toBeLessThan(4900 - 400);
		expect(long.center![0]).toBeCloseTo(10);

		const tiny = routes.get('2')!;
		expect(tiny.center).toBeNull();
		expect(toLngLat(tiny)).toEqual([]);
	});

	it('turns a placed route back into map coordinates', () => {
		const [from, to] = toLngLat(toRoutes(new Map([['1', line]])).get('1')!);
		expect(from[1]).toBeCloseTo(10, 4);
		expect(from[0]).toBeGreaterThan(-40 + 0.0018);
		expect(to[0]).toBeLessThan(-40 + 0.0449 - 0.0018);
	});

	it('drops GPS jumps but keeps both halves of a real gap', () => {
		const far: LatLon = [11, -40];
		expect(dropJumps([far, ...line])).toEqual(line);
		const gap = [...line.slice(0, 200), ...line.slice(300)];
		expect(dropJumps(gap)).toHaveLength(gap.length);
	});

	it('leaves out recordings that barely move', () => {
		const still: LatLon[] = Array.from({ length: 50 }, (_, i) => [10, -40 + (i % 2) * 0.0001]);
		expect(toRoutes(new Map([['1', still]])).size).toBe(0);
	});

	it('attaches routes to activities from the zip', async () => {
		const csv =
			'Activity ID,Activity Date,Activity Type,Filename\n1,"Mar 10, 2024, 6:03:02 PM",Run,activities/5.gpx\n2,"Mar 11, 2024, 6:03:02 PM",Run,\n';
		const zip = zipSync({ 'activities.csv': strToU8(csv), 'activities/5.gpx': strToU8(gpx(line)) });
		const [a, b] = await parse(new File([zip], 'e.zip'));
		expect(a.route?.points).toHaveLength(2);
		expect(b.route).toBeNull();
	});
});
