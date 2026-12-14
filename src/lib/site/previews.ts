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
