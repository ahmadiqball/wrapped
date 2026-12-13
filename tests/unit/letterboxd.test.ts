import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
	cleanDate,
	cleanRating,
	NotALetterboxdExport,
	parse,
	parseExport
} from '#lib/sources/letterboxd/parse.ts';
import { compute, readYears, weekday } from '#lib/sources/letterboxd/compute.ts';
import {
	pickArticle,
	pickItem,
	toDetails,
	wikisOf,
	type WikidataItem
} from '#lib/sources/letterboxd/films.ts';
import { countries, genres, withPosters } from '#lib/sources/letterboxd/ui/derive.ts';
import { viewerType } from '#lib/sources/letterboxd/ui/type.ts';
import type { DiaryEntry } from '#lib/sources/letterboxd/types.ts';

const DIR = 'tests/fixtures/letterboxd-sample';

/** The sample export as { "likes/films.csv": text, … }, like an unzipped export. */
function sampleFiles(dir = DIR): Record<string, string> {
	const out: Record<string, string> = {};
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) Object.assign(out, sampleFiles(path));
		else out[relative(DIR, path)] = readFileSync(path, 'utf8');
	}
	return out;
}

const entries = parseExport(sampleFiles());

describe('parse helpers', () => {
	it('normalises dates', () => {
		expect(cleanDate('2026-3-1')).toBe('2026-03-01');
		expect(cleanDate('2026/03/01')).toBe('2026-03-01');
		expect(cleanDate('')).toBeNull();
	});

	it('keeps half-star ratings and drops missing ones', () => {
		expect(cleanRating('4.5')).toBe(4.5);
		expect(cleanRating('')).toBeNull();
		expect(cleanRating('0')).toBeNull();
		expect(cleanRating('7')).toBeNull();
	});
});

describe('parseExport', () => {
	it('reads every diary entry', () => {
		expect(entries).toHaveLength(47);
	});

	it('reads ratings, rewatches, likes and tags', () => {
		const casablanca = entries.find((e) => e.name === 'Casablanca')!;
		expect(casablanca).toMatchObject({
			year: 1942,
			watched: '2026-01-25',
			rating: 4,
			rewatch: false
		});
		expect(casablanca.tags).toEqual(['classics']);
		const arrival = entries.filter((e) => e.name === 'Arrival');
		expect(arrival.map((e) => e.rewatch)).toEqual([false, true, true]);
		expect(arrival.every((e) => e.liked)).toBe(true);
		expect(entries.find((e) => e.name === 'Do the Right Thing')!.rating).toBeNull();
	});

	it('finds files inside the export folder of a ZIP', () => {
		const prefixed = Object.fromEntries(
			Object.entries(sampleFiles()).map(([p, t]) => [`letterboxd-sample-viewer-2026-12-13/${p}`, t])
		);
		expect(parseExport(prefixed)).toHaveLength(47);
	});

	it('accepts the ZIP itself, or diary.csv on its own', async () => {
		const zip = zipSync(
			Object.fromEntries(Object.entries(sampleFiles()).map(([p, t]) => [p, strToU8(t)]))
		);
		expect(await parse(new File([zip], 'letterboxd.zip'))).toHaveLength(47);
		const diary = sampleFiles()['diary.csv'];
		const fromCsv = await parse(new File([diary], 'diary.csv'));
		expect(fromCsv).toHaveLength(47);
		// Without likes/films.csv nothing is liked, but everything else still parses.
		expect(fromCsv.some((e) => e.liked)).toBe(false);
	});

	it('rejects files that are not Letterboxd exports', async () => {
		expect(() => parseExport({ 'watched.csv': 'Date,Name\n' })).toThrow(NotALetterboxdExport);
		expect(() => parseExport({ 'diary.csv': 'Title,Author\nA,B\n' })).toThrow(NotALetterboxdExport);
		await expect(parse(new File(['Title,Author\nA,B\n'], 'x.csv'))).rejects.toThrow(
			NotALetterboxdExport
		);
	});
});

describe('readYears', () => {
	it('lists years with diary entries, newest first', () => {
		expect(readYears(entries)).toEqual([2026, 2025]);
	});
});

describe('weekday', () => {
	it('counts from Monday', () => {
		expect(weekday('2026-12-14')).toBe(0); // a Monday
		expect(weekday('2026-12-13')).toBe(6); // a Sunday
	});
});

describe('compute', () => {
	const stats = compute(entries, 2026);

	it('counts viewings, films and rewatches', () => {
		expect(stats.entries).toBe(44);
		expect(stats.films).toHaveLength(43);
		expect(stats.rewatches).toBe(7);
		expect(compute(entries, 2025).entries).toBe(3);
	});

	it('buckets viewings by month and weekday', () => {
		expect(stats.months).toEqual([4, 3, 5, 3, 3, 4, 7, 2, 3, 4, 3, 3]);
		expect(stats.busiestMonth).toBe(6);
		expect(stats.weekdays).toEqual([2, 0, 0, 0, 0, 28, 14]);
		expect(stats.busiestWeekday).toBe(5);
	});

	it('finds the longest streak, earliest first on a tie', () => {
		expect(stats.streak).toEqual({ days: 2, start: '2026-01-03', end: '2026-01-04' });
	});

	it('averages ratings per film and counts likes', () => {
		expect(stats.averageRating).toBe(4.06);
		expect(stats.rated).toBe(42);
		expect(stats.liked).toBe(10);
	});

	it('ranks the top five by rating, then likes, then first watched', () => {
		expect(stats.top.map((f) => f.name)).toEqual([
			'Past Lives',
			'Arrival',
			'Dune: Part Two',
			'Spirited Away',
			'Aftersun'
		]);
	});

	it('finds the most-watched film', () => {
		expect(stats.mostWatched).toMatchObject({ name: 'Arrival', views: 2 });
	});

	it('groups films by release decade', () => {
		expect(stats.decades).toEqual([
			{ decade: 1940, films: 1 },
			{ decade: 1950, films: 2 },
			{ decade: 1960, films: 1 },
			{ decade: 1970, films: 2 },
			{ decade: 1980, films: 2 },
			{ decade: 1990, films: 1 },
			{ decade: 2000, films: 6 },
			{ decade: 2010, films: 9 },
			{ decade: 2020, films: 19 }
		]);
		expect(stats.oldest?.name).toBe('Casablanca');
		expect(stats.newest?.name).toBe('One Battle After Another');
	});

	it('finds the busiest day only when two films share one', () => {
		expect(stats.busiestDay).toBeNull();
		const doubleBill: DiaryEntry[] = ['A', 'B'].map((name) => ({
			name,
			year: 2000,
			watched: '2026-05-01',
			rating: null,
			rewatch: false,
			liked: false,
			tags: []
		}));
		expect(compute(doubleBill, 2026).busiestDay?.films.map((f) => f.name)).toEqual(['A', 'B']);
	});

	it('returns empty-but-valid stats for a year with no viewing', () => {
		const empty = compute(entries, 2019);
		expect(empty.entries).toBe(0);
		expect(empty.busiestMonth).toBeNull();
		expect(empty.streak).toBeNull();
		expect(empty.top).toEqual([]);
		expect(empty.mostWatched).toBeNull();
		expect(empty.oldest).toBeNull();
	});
});

describe('pickArticle', () => {
	// Real Wikipedia search results (trimmed), for the query "<title> <year> film".
	const hit = (index: number, title: string, description = '', item = 'Q1', poster = true) => ({
		index,
		title,
		description,
		pageprops: { wikibase_item: item },
		...(poster ? { thumbnail: { source: `https://upload.wikimedia.org/${index}.jpg` } } : {})
	});

	it('skips soundtracks and disambiguation pages', () => {
		const hits = [
			hit(2, 'Pulp Fiction (soundtrack)', '1994 soundtrack album'),
			hit(3, 'Pulp fiction', 'Topics referred to by the same term', 'Q395227', false),
			hit(1, 'Pulp Fiction', '1994 film by Quentin Tarantino', 'Q104123')
		];
		expect(pickArticle({ name: 'Pulp Fiction', year: 1994 }, hits)).toEqual({
			article: 'Pulp Fiction',
			item: 'Q104123',
			poster: 'https://upload.wikimedia.org/1.jpg'
		});
	});

	it('reads the year from the disambiguator and rejects other films in a series', () => {
		const hits = [
			hit(1, 'Dune (2021 film)', 'Film by Denis Villeneuve', 'Q60834962'),
			hit(2, 'Dune: Part Two', '2024 film by Denis Villeneuve', 'Q109228991')
		];
		expect(pickArticle({ name: 'Dune', year: 2021 }, hits)?.item).toBe('Q60834962');
		expect(pickArticle({ name: 'Dune: Part Two', year: 2024 }, hits)?.item).toBe('Q109228991');
		expect(pickArticle({ name: 'Dune', year: 1984 }, hits)).toBeNull();
	});

	it('ignores punctuation and the video game of the same name', () => {
		const hits = [
			hit(1, 'WALL-E (video game)', '2008 movie video game', 'Q1328166'),
			hit(2, 'WALL·E', '2008 film by Andrew Stanton', 'Q104905')
		];
		expect(pickArticle({ name: 'WALL-E', year: 2008 }, hits)?.item).toBe('Q104905');
	});

	it('finds nothing when no hit is the film', () => {
		expect(
			pickArticle({ name: 'Her', year: 2013 }, [
				hit(1, 'Her', 'Topics referred to by the same term')
			])
		).toBeNull();
	});
});

describe('toDetails', () => {
	it('cleans Wikidata values', () => {
		expect(
			toDetails({
				runtime: { value: '154' },
				directors: { value: 'Quentin Tarantino' },
				genres: { value: 'crime film|gangster film|crime film' },
				countries: { value: 'United States' }
			})
		).toEqual({
			runtime: 154,
			directors: ['Quentin Tarantino'],
			genres: ['crime', 'gangster'],
			countries: ['United States']
		});
		expect(toDetails({}).runtime).toBeNull();
	});
});

describe('pickItem (Wikidata fallback)', () => {
	const released = (year: number) => ({
		P577: [{ mainsnak: { datavalue: { value: { time: `+${year}-01-01T00:00:00Z` } } } }]
	});

	it('matches a name in any language and checks the year', () => {
		const items: WikidataItem[] = [
			{
				id: 'Q4457761',
				labels: { ru: { value: 'Тимур и его команда' }, pl: { value: 'Timur i jego drużyna' } },
				claims: released(1940)
			},
			{
				id: 'Q130611912',
				labels: {
					en: { value: 'The Siege at Thorn High' },
					id: { value: 'Pengepungan di Bukit Duri' }
				},
				claims: released(2025)
			}
		];
		expect(pickItem({ name: 'The Siege at Thorn High', year: 2025 }, items)?.id).toBe('Q130611912');
		expect(pickItem({ name: 'Pengepungan di Bukit Duri', year: 2025 }, items)?.id).toBe(
			'Q130611912'
		);
		expect(pickItem({ name: 'The Siege at Thorn High', year: 2019 }, items)).toBeNull();
		expect(pickItem({ name: 'Timur', year: 2025 }, items)).toBeNull();
	});

	it('accepts an undated item only when it is the one exact match', () => {
		const timur = { id: 'Q141873730', labels: { id: { value: 'Timur' } } };
		expect(pickItem({ name: 'Timur', year: 2025 }, [timur])?.id).toBe('Q141873730');
		expect(pickItem({ name: 'Timur', year: 2025 }, [timur, { ...timur, id: 'Q2' }])).toBeNull();
	});

	it('lists language Wikipedias, English first, skipping Commons', () => {
		expect(
			wikisOf({
				id: 'Q1',
				sitelinks: {
					idwiki: { site: 'idwiki', title: 'Timur (film)' },
					commonswiki: { site: 'commonswiki', title: 'Category:Timur' },
					enwiki: { site: 'enwiki', title: 'Timur (2025 film)' },
					idwikiquote: { site: 'idwikiquote', title: 'Timur' }
				}
			})
		).toEqual([
			{ lang: 'en', title: 'Timur (2025 film)' },
			{ lang: 'id', title: 'Timur (film)' }
		]);
	});
});

describe('withPosters', () => {
	const stats = compute(entries, 2026);
	const top = stats.top;

	it('leaves out films with no poster from backdrops', () => {
		const posters = { [top[0].key]: 'data:a', [top[2].key]: 'data:c' };
		expect(withPosters({ ...stats, posters }, top).map((f) => f.name)).toEqual([
			top[0].name,
			top[2].name
		]);
	});

	it('keeps every film, as title cards, when none has a poster', () => {
		expect(withPosters({ ...stats, posters: {} }, top)).toEqual(top);
	});
});

describe('viewerType', () => {
	const stats = compute(entries, 2026);

	it('names a type and backs it with a number and films from the year', () => {
		const t = viewerType(stats);
		expect(t.name).toMatch(/^The /);
		expect(t.why).toMatch(/\d/);
		for (const f of t.proof) expect(stats.films).toContainEqual(f);
	});

	it('never picks a type from rewatches', () => {
		const t = viewerType({ ...stats, rewatches: stats.entries });
		expect(t.name).not.toBe('The Rewatcher');
	});

	it('spots a weekend binger', () => {
		const weekdays = [0, 0, 0, 0, 0, 20, 20];
		const t = viewerType({ ...stats, weekdays, averageRating: 3.5, streak: null, entries: 40 });
		expect(t.name).toBe('The Weekend Binger');
	});
});

describe('genres and countries', () => {
	const stats = compute(entries, 2026);
	const [a, b, c] = stats.films;
	const withDetails = {
		...stats,
		details: {
			[a.key]: { runtime: 100, directors: [], genres: ['drama', 'romance'], countries: ['Japan'] },
			[b.key]: { runtime: 100, directors: [], genres: ['drama', 'drama'], countries: ['France'] },
			[c.key]: { runtime: 100, directors: [], genres: ['comedy'], countries: ['Japan'] }
		}
	};

	it('counts each film once per genre, most first', () => {
		expect(genres(withDetails).map((g) => [g.name, g.films.length])).toEqual([
			['drama', 2],
			['comedy', 1],
			['romance', 1]
		]);
	});

	it('counts countries the same way', () => {
		expect(countries(withDetails).map((g) => g.name)).toEqual(['Japan', 'France']);
	});
});
