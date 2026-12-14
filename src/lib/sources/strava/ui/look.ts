/** Which photos a year gets: trails for trail runners and hikers, the city for everyone else. */
import crossing from '../photos/crossing.webp';
import mist from '../photos/mist.webp';
import mountain from '../photos/mountain.webp';
import path from '../photos/path.webp';
import streets from '../photos/streets.webp';
import tower from '../photos/tower.webp';
import { isTrailYear } from '../facts';
import type { StravaStats } from '../types';

export const photos = { crossing, mist, mountain, path, streets, tower };

export const photosFor = (s: StravaStats) =>
	isTrailYear(s) ? { year: path, persona: mist } : { year: streets, persona: crossing };
