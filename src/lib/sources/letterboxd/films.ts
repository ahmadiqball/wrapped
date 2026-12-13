/**
 * Posters and film facts, without an API key.
 *
 * 1. Wikipedia search finds each film's article from its title and release year, and in the
 *    same request returns the article's lead image (for a film, its poster), its short
 *    description ("1994 film by Quentin Tarantino") and its Wikidata item.
 * 2. Films English Wikipedia doesn't have (often regional or recent ones) are looked up on
 *    Wikidata by their name in any language, and take a poster from whichever language's
 *    Wikipedia has one for them.
 * 3. Wikidata returns runtime, directors, genres and countries for all those items at once.
 *
 * Wikipedia, Wikidata and upload.wikimedia.org all answer with CORS headers. Only titles and
 * release years leave the browser; never ratings, dates or anything else.
 */
import { fetchAsDataUrl, toneOf } from '../goodreads/covers';
import type { Tone } from '../goodreads/types';
import type { FilmDetails, FilmRef, LetterboxdStats } from './types';

const WIKI = 'https://en.wikipedia.org/w/api.php';
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
const WDQS = 'https://query.wikidata.org/sparql';
/** Wikimedia asks browser apps to identify themselves with an Api-User-Agent header. */
const AGENT = 'wrapped-for-anything/0.1 (browser app; posters for a year-in-film recap)';

export interface SearchHit {
	title: string;
	index: number;
	description?: string;
	pageprops?: { wikibase_item?: string };
	thumbnail?: { source: string };
}

export interface Match {
	/** Article title ("lang:Title" outside English), or null when only Wikidata has the film. */
	article: string | null;
	/** Wikidata item, e.g. "Q104123". */
	item: string | null;
	/** Poster thumbnail URL, about 500px wide. */
	poster: string | null;
}

const norm = (s: string) =>
	s
		.normalize('NFKD')
		.toLowerCase()
		.replace(/&/g, 'and')
		.replace(/[^a-z0-9]/g, '');

/**
 * The search hit that is this film's article: same title once the disambiguator is
 * removed ("Her (2013 film)" → "Her"), and either a film disambiguator or a description
 * that calls it a film. Years must agree within one (festival premieres come early).
 */
export function pickArticle(film: Pick<FilmRef, 'name' | 'year'>, hits: SearchHit[]): Match | null {
	const years = (s: string) => [...s.matchAll(/\b(18|19|20)\d\d\b/g)].map((m) => Number(m[0]));
	for (const hit of [...hits].sort((a, b) => a.index - b.index)) {
		const m = /^(.*?)(?: \(([^)]*)\))?$/.exec(hit.title)!;
		const [base, paren = ''] = [m[1], m[2]];
		if (norm(base) !== norm(film.name)) continue;
		const desc = hit.description ?? '';
		const filmish = /\bfilm\b/i.test(paren) || /\b(film|movie)\b/i.test(desc);
		if (!filmish || /soundtrack|video game|novel|album/i.test(paren + ' ' + desc)) continue;
		const stated = [...years(paren), ...years(desc)];
		if (film.year !== null && stated.length && !stated.some((y) => Math.abs(y - film.year!) <= 1))
			continue;
		return {
			article: hit.title,
			item: hit.pageprops?.wikibase_item ?? null,
			poster: hit.thumbnail?.source ?? null
		};
	}
	return null;
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
	try {
		const res = await fetch(url, {
			signal,
			headers: {
				Accept: 'application/sparql-results+json, application/json',
				'Api-User-Agent': AGENT
			}
		});
		return res.ok ? ((await res.json()) as T) : null;
	} catch {
		return null;
	}
}

export async function searchFilm(
	film: Pick<FilmRef, 'name' | 'year'>,
	timeoutMs = 10000
): Promise<Match | null> {
	const params = new URLSearchParams({
		action: 'query',
		format: 'json',
		formatversion: '2',
		origin: '*',
		generator: 'search',
		gsrsearch: `${film.name} ${film.year ?? ''} film`,
		gsrlimit: '5',
		prop: 'pageimages|pageprops|description',
		ppprop: 'wikibase_item',
		piprop: 'thumbnail',
		pithumbsize: '500',
		// Film posters are almost never freely licensed; without this they're left out.
		pilicense: 'any'
	});
	const data = await getJson<{ query?: { pages?: SearchHit[] } }>(
		`${WIKI}?${params}`,
		AbortSignal.timeout(timeoutMs)
	);
	return pickArticle(film, data?.query?.pages ?? []);
}

/** A Wikidata item, as much of it as the fallback needs. */
export interface WikidataItem {
	id: string;
	labels?: Record<string, { value: string }>;
	aliases?: Record<string, { value: string }[]>;
	claims?: { P577?: { mainsnak: { datavalue?: { value: { time: string } } } }[] };
	sitelinks?: Record<string, { site: string; title: string }>;
}

/**
 * The item that is this film: one of its names in any language matches the title exactly,
 * and its release year is within one of Letterboxd's. An item with no release date only
 * counts when it is the one exact match, as there is nothing to check it against.
 */
export function pickItem(
	film: Pick<FilmRef, 'name' | 'year'>,
	items: WikidataItem[]
): WikidataItem | null {
	const exact = items.filter((it) =>
		[
			...Object.values(it.labels ?? {}).map((l) => l.value),
			...Object.values(it.aliases ?? {}).flatMap((a) => a.map((l) => l.value))
		].some((name) => norm(name) === norm(film.name))
	);
	const yearsOf = (it: WikidataItem) =>
		(it.claims?.P577 ?? []).flatMap((c) => {
			const t = c.mainsnak.datavalue?.value.time;
			return t ? [Number(t.slice(1, 5))] : [];
		});
	if (film.year !== null) {
		const dated = exact.find((it) => yearsOf(it).some((y) => Math.abs(y - film.year!) <= 1));
		if (dated) return dated;
	}
	const undated = exact.filter((it) => yearsOf(it).length === 0);
	return exact.length === 1 && undated.length === 1 ? undated[0] : null;
}

/** Language Wikipedias an item has an article on, English first. */
export function wikisOf(item: WikidataItem): { lang: string; title: string }[] {
	return Object.values(item.sitelinks ?? {})
		.filter(
			(l) =>
				/^[a-z_]+wiki$/.test(l.site) && !['commonswiki', 'specieswiki', 'metawiki'].includes(l.site)
		)
		.map((l) => ({ lang: l.site.slice(0, -4).replace(/_/g, '-'), title: l.title }))
		.sort((a, b) => Number(b.lang === 'en') - Number(a.lang === 'en'));
}

/** Fallback for films English Wikipedia search missed: Wikidata by name, then any Wikipedia. */
export async function searchWikidata(
	film: Pick<FilmRef, 'name' | 'year'>,
	timeoutMs = 10000
): Promise<Match | null> {
	const signal = () => AbortSignal.timeout(timeoutMs);
	const quoted = film.name.replace(/"/g, '');
	const search = new URLSearchParams({
		action: 'query',
		format: 'json',
		origin: '*',
		list: 'search',
		srsearch: `inlabel:"${quoted}" haswbstatement:P31=Q11424`,
		srlimit: '7'
	});
	const found = await getJson<{ query?: { search?: { title: string }[] } }>(
		`${WIKIDATA}?${search}`,
		signal()
	);
	const ids = found?.query?.search?.map((r) => r.title) ?? [];
	if (!ids.length) return null;

	const get = new URLSearchParams({
		action: 'wbgetentities',
		format: 'json',
		origin: '*',
		ids: ids.join('|'),
		props: 'labels|aliases|claims|sitelinks'
	});
	const data = await getJson<{ entities?: Record<string, WikidataItem> }>(
		`${WIKIDATA}?${get}`,
		signal()
	);
	const item = pickItem(film, Object.values(data?.entities ?? {}));
	if (!item) return null;

	// The first of its Wikipedia articles (up to four tried) that has a lead image.
	for (const { lang, title } of wikisOf(item).slice(0, 4)) {
		const params = new URLSearchParams({
			action: 'query',
			format: 'json',
			formatversion: '2',
			origin: '*',
			titles: title,
			prop: 'pageimages',
			piprop: 'thumbnail',
			pithumbsize: '500',
			pilicense: 'any'
		});
		const page = await getJson<{ query?: { pages?: { thumbnail?: { source: string } }[] } }>(
			`https://${lang}.wikipedia.org/w/api.php?${params}`,
			signal()
		);
		const poster = page?.query?.pages?.[0]?.thumbnail?.source;
		if (poster) return { article: `${lang}:${title}`, item: item.id, poster };
	}
	return { article: null, item: item.id, poster: null };
}

type Binding = Record<string, { value: string } | undefined>;
const list = (s: string | undefined) => (s ? [...new Set(s.split('|').filter(Boolean))] : []);

/** SPARQL for runtime, directors, genres and countries of the given Wikidata items. */
export function detailsQuery(items: string[]): string {
	return `SELECT ?film (SAMPLE(?dur) AS ?runtime)
  (GROUP_CONCAT(DISTINCT ?dirL; separator="|") AS ?directors)
  (GROUP_CONCAT(DISTINCT ?genreL; separator="|") AS ?genres)
  (GROUP_CONCAT(DISTINCT ?countryL; separator="|") AS ?countries)
WHERE {
  VALUES ?film { ${items.map((q) => `wd:${q}`).join(' ')} }
  OPTIONAL { ?film wdt:P2047 ?dur }
  OPTIONAL { ?film wdt:P57 ?dir. ?dir rdfs:label ?dirL. FILTER(LANG(?dirL) = "en") }
  OPTIONAL { ?film wdt:P136 ?genre. ?genre rdfs:label ?genreL. FILTER(LANG(?genreL) = "en") }
  OPTIONAL { ?film wdt:P495 ?country. ?country rdfs:label ?countryL. FILTER(LANG(?countryL) = "en") }
}
GROUP BY ?film`;
}

/** One SPARQL result row → details. "science fiction film" → "science fiction". */
export function toDetails(row: Binding): FilmDetails {
	const runtime = Math.round(Number(row.runtime?.value));
	return {
		runtime: runtime > 0 && runtime < 1000 ? runtime : null,
		directors: list(row.directors?.value),
		genres: list(row.genres?.value).map((g) => g.replace(/ film$/, '')),
		countries: list(row.countries?.value)
	};
}

export async function filmDetails(
	items: string[],
	timeoutMs = 20000
): Promise<Record<string, FilmDetails>> {
	const out: Record<string, FilmDetails> = {};
	for (let i = 0; i < items.length; i += 50) {
		const query = detailsQuery(items.slice(i, i + 50));
		const data = await getJson<{ results: { bindings: Binding[] } }>(
			`${WDQS}?format=json&query=${encodeURIComponent(query)}`,
			AbortSignal.timeout(timeoutMs)
		);
		for (const row of data?.results.bindings ?? []) {
			const item = row.film?.value.split('/').at(-1);
			if (item) out[item] = toDetails(row);
		}
	}
	return out;
}

/**
 * Re-encodes a poster as a JPEG at most `maxWidth` wide. Wikipedia serves many posters as
 * PNG; as JPEG they're about a quarter of the size and look the same on a card, which keeps
 * a year's posters small enough to keep in the tab's session storage.
 */
export async function shrink(dataUrl: string, maxWidth = 500, quality = 0.82): Promise<string> {
	try {
		const img = new Image();
		img.src = dataUrl;
		await img.decode();
		const w = Math.min(maxWidth, img.naturalWidth);
		const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
		const canvas = document.createElement('canvas');
		[canvas.width, canvas.height] = [w, h];
		canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
		const jpeg = canvas.toDataURL('image/jpeg', quality);
		return jpeg.length < dataUrl.length ? jpeg : dataUrl;
	} catch {
		return dataUrl;
	}
}

/**
 * Fills in `posters`, `tones` and then `details`. Posters arrive one by one, each reported
 * through `onProgress`; details follow in one Wikidata request.
 */
export async function loadFilms(
	stats: LetterboxdStats,
	onProgress?: (done: number, total: number, partial: LetterboxdStats) => void,
	{ concurrency = 4, timeoutMs = 10000 } = {}
): Promise<LetterboxdStats> {
	const total = stats.films.length;
	const posters: Record<string, string> = { ...stats.posters };
	const tones: Record<string, Tone> = { ...stats.tones };
	const details: Record<string, FilmDetails> = { ...stats.details };
	const items: Record<string, string> = {};
	const snapshot = () => ({
		...stats,
		posters: { ...posters },
		tones: { ...tones },
		details: { ...details }
	});

	const todo = stats.films.filter((f) => !(f.key in posters) || !(f.key in details));
	let done = total - todo.length;
	onProgress?.(done, total, stats);

	const worker = async () => {
		for (let film = todo.shift(); film; film = todo.shift()) {
			let match = await searchFilm(film, timeoutMs);
			if (!match?.poster) {
				const fallback = await searchWikidata(film, timeoutMs);
				if (fallback && (fallback.poster || !match)) match = fallback;
			}
			if (match?.item) items[film.key] = match.item;
			if (match?.poster && !(film.key in posters)) {
				const fetched = await fetchAsDataUrl(match.poster, AbortSignal.timeout(timeoutMs));
				const data = fetched && (await shrink(fetched));
				if (data) {
					posters[film.key] = data;
					const tone = await toneOf(data);
					if (tone) tones[film.key] = tone;
				}
			}
			onProgress?.(++done, total, snapshot());
		}
	};
	await Promise.all(Array.from({ length: concurrency }, worker));

	const byItem = await filmDetails([...new Set(Object.values(items))]);
	for (const [key, item] of Object.entries(items)) if (byItem[item]) details[key] = byItem[item];
	return snapshot();
}
