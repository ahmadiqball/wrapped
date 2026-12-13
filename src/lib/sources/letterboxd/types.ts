import type { Tone } from '../goodreads/types';

/** One logged viewing from the Letterboxd diary. */
export interface DiaryEntry {
	name: string;
	/** Release year, as Letterboxd records it. */
	year: number | null;
	/** Day watched, ISO `YYYY-MM-DD`. */
	watched: string;
	/** 0.5–5 in half stars, or null when not rated. */
	rating: number | null;
	rewatch: boolean;
	/** Whether the film is in the user's liked films (likes/films.csv). */
	liked: boolean;
	tags: string[];
}

/** A film as it appears in the year: one per film, however many times it was watched. */
export interface FilmRef {
	/** `name|year`, the join key between files and for posters and details. */
	key: string;
	name: string;
	year: number | null;
	/** Latest rating given this year (or the current rating, if this year's logs weren't rated). */
	rating: number | null;
	liked: boolean;
	/** First viewing this year. */
	firstWatched: string;
	/** Viewings this year. */
	views: number;
}

/** Facts about a film from Wikidata and Wikipedia, filled in by `enrich`. */
export interface FilmDetails {
	runtime: number | null;
	directors: string[];
	genres: string[];
	countries: string[];
}

export interface LetterboxdStats {
	year: number;
	/** Diary entries in the year (every viewing, rewatches included). */
	entries: number;
	/** Rewatch-flagged entries. */
	rewatches: number;
	/** Every film watched this year, in order of first viewing. */
	films: FilmRef[];
	/** Viewings per month, January first. */
	months: number[];
	busiestMonth: number | null;
	/** Viewings per weekday, Monday first. */
	weekdays: number[];
	busiestWeekday: number | null;
	/** Longest run of consecutive days with at least one film (2+ days), or null. */
	streak: { days: number; start: string; end: string } | null;
	/** The single day with the most films (2+), or null. */
	busiestDay: { date: string; films: FilmRef[] } | null;
	/** Average of each rated film's rating. */
	averageRating: number | null;
	rated: number;
	liked: number;
	/** Best films of the year, up to five: rating, then liked, then first watched. */
	top: FilmRef[];
	/** The film watched most times this year (2+), or null. */
	mostWatched: FilmRef | null;
	/** Films per release decade, oldest decade first. */
	decades: { decade: number; films: number }[];
	oldest: FilmRef | null;
	newest: FilmRef | null;
	/** Films released in the wrap year itself. */
	newReleases: number;
	/** Film key to a poster as a data: URL. Filled in by `enrich`. */
	posters: Record<string, string>;
	/** Film key to colours from its poster. Filled in by `enrich`. */
	tones: Record<string, Tone>;
	/** Film key to Wikidata facts. Filled in by `enrich`. */
	details: Record<string, FilmDetails>;
}
