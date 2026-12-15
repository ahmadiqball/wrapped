import { asset } from '$app/paths';

/** Sample cards shown in the phone mock-ups: made from the sample exports, not anyone's data. */
const frame = (file: Parameters<typeof asset>[0], alt: string) => ({ src: asset(file), alt });

export const goodreadsFrames = [
	frame('previews/goodreads-01-intro.webp', 'Sample card: 34 books read'),
	frame(
		'previews/goodreads-04-book-of-the-year.webp',
		'Sample card: book of the year, Project Hail Mary'
	),
	frame('previews/goodreads-03-pace.webp', 'Sample card: August was a lot'),
	frame('previews/goodreads-09-outro.webp', 'Sample card: that was 2026')
];

export const letterboxdFrames = [
	frame(
		'previews/letterboxd-02-film-of-the-year.webp',
		'Sample card: film of the year, Past Lives'
	),
	frame('previews/letterboxd-01-intro.webp', 'Sample card: 43 films, 96 hours, 7 rewatches'),
	frame('previews/letterboxd-04-months.webp', 'Sample card: July was a lot'),
	frame('previews/letterboxd-06-director.webp', 'Sample card: your director, Denis Villeneuve')
];

export const stravaFrames = [
	frame('previews/strava-01-year.webp', 'Sample card: a year on Strava in four numbers'),
	frame('previews/strava-03-city.webp', 'Sample card: routes glowing on a 3D map of Barcelona'),
	frame('previews/strava-09-clock.webp', 'Sample card: every run around a 24-hour clock'),
	frame('previews/strava-16-recap.webp', 'Sample card: every route of the year in a grid')
];

/** A sample's best cards, in the row at the top of its upload page. */
const showcase = (source: string, cards: [id: string, alt: string][]) =>
	cards.map(([id, alt]) => ({
		id,
		...frame(
			`previews/${source}-row-${id}.webp` as Parameters<typeof asset>[0],
			`Sample card: ${alt}`
		)
	}));

export const stravaShowcase = showcase('strava', [
	['year', 'Your year in four numbers'],
	['city', 'Every route lit up on a 3D map of the city'],
	['races', 'Your top three races, drawn in 3D'],
	['clock', 'Every run around a 24-hour clock'],
	['ridges', 'Your races as ridgelines over a photo'],
	['month', 'Your biggest month, with its routes'],
	['climb', 'How high you climbed, against a mountain'],
	['recap', 'Every route of the year, with the numbers']
]);

export const goodreadsShowcase = showcase('goodreads', [
	['intro', 'Books and pages read this year'],
	['book-of-the-year', 'Your book of the year'],
	['top-5', 'Your top five books'],
	['pace', 'Your busiest reading month'],
	['library-card', 'Your year as a library card'],
	['hot-take', "Your rating against everyone else's"],
	['author', 'Your most-read author'],
	['recap', 'The whole year on one card']
]);

export const letterboxdShowcase = showcase('letterboxd', [
	['film-of-the-year', 'Your film of the year'],
	['intro', 'Films, hours and hearts'],
	['top-5', 'Your top five films'],
	['ticket', 'Your year as a cinema ticket'],
	['genres', 'The genres you watched most'],
	['months', 'Your busiest month, one dot per film'],
	['director', 'Your most-watched director'],
	['recap', 'The whole year on one card']
]);

/**
 * Stories soundtrack per wrap: CC0 tracks in ./music, named after the source. A source
 * without a file simply has no music.
 */
const tracks = import.meta.glob<string>('./music/*.mp3', {
	query: '?url',
	import: 'default',
	eager: true
});

export const soundtrack = {
	goodreads: tracks['./music/goodreads.mp3'] as string | undefined,
	letterboxd: tracks['./music/letterboxd.mp3'] as string | undefined,
	strava: tracks['./music/strava.mp3'] as string | undefined
};
