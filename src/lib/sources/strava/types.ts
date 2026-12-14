import type { Best, Efforts } from './best';
import type { Profile, Route } from './routes';

export type Sport = 'run' | 'ride' | 'swim' | 'walk' | 'hike' | 'gym' | 'other';

/** One row of activities.csv, cleaned up. Metric throughout. */
export interface Activity {
	id: string;
	name: string;
	/** Strava's own type, e.g. "Trail Run". */
	type: string;
	sport: Sport;
	/** Local wall-clock start, `YYYY-MM-DDTHH:MM`. */
	start: string;
	/** Metres; 0 for activities without distance (gym, yoga). */
	distance: number;
	/** Seconds moving (elapsed time when there's no moving time). */
	moving: number;
	/** Seconds from start to finish, stops included: what a race result says. */
	elapsed?: number;
	/** Marked as a race on Strava (or named one). Missing in wraps saved before this was read. */
	race?: boolean;
	/** Quickest times inside this run, from its recording. */
	efforts?: Efforts;
	/** Metres climbed. */
	climb: number;
	/** Path of the recorded file inside the export, for its route; null for manual entries. */
	file: string | null;
	/** The recorded route; null without GPS. */
	route: Route | null;
	/** The route with its climbs, only for the runs that can be on the race cards. */
	profile?: Profile;
}

export interface SportTotal {
	sport: Sport;
	count: number;
	distance: number;
	moving: number;
}

/** Last year's numbers, to hold this year against. */
export interface LastYear {
	year: number;
	count: number;
	distance: number;
	climb: number;
	/** Metres per day of the year, from 1 January. */
	days: number[];
}

/** A town and the activities whose routes were closest to it. */
export interface Place {
	name: string;
	/** Activity ids. */
	ids: string[];
}

/** The pictures drawn from real maps, as JPEG data: URLs. Missing ones fall back to plain lines. */
export type MapId =
	'city' | 'places' | 'month' | 'longest' | 'highest' | 'fastest' | 'records' | 'plain';

export interface StravaStats {
	year: number;
	count: number;
	distance: number;
	moving: number;
	climb: number;
	/** Every activity this year, in order. */
	activities: Activity[];
	/** Most activities first. */
	sports: SportTotal[];
	/** Seconds moving per month, January first. Time, so every sport counts alike. */
	months: number[];
	busiestMonth: number | null;
	/** Activities per weekday, Monday first. */
	weekdays: number[];
	busiestWeekday: number | null;
	/** Activities per starting hour, 0 to 23. */
	hours: number[];
	activeDays: number;
	/** Longest run of consecutive days with an activity (2+), or null. */
	streak: { days: number; start: string; end: string } | null;
	/** Furthest single activity. */
	longest: Activity | null;
	/** Most climbing in one activity. */
	highest: Activity | null;
	last: LastYear | null;
	/** This year's best times over the classic distances, shortest first. */
	bests: Best[];
	/** Most visited first; empty until the map service has named them. */
	places: Place[];
	maps: Partial<Record<MapId, string>>;
}
