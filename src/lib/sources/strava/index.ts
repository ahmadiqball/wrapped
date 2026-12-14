import '@fontsource-variable/inter-tight';
import './theme.css';

import type { WrapSource } from '#lib/core/types.ts';
import type { Activity, StravaStats } from './types';
import { parse } from './parse';
import { compute } from './compute';
import { clockOf, heightFor, quickRun, recordsOf, roadAndTrail, byType } from './facts';
import { recapOf } from './ui/recap';
import { drawMaps } from './maps/index';
import Mark from './Mark.svelte';
import City from './cards/City.svelte';
import Climb from './cards/Climb.svelte';
import Clock from './cards/Clock.svelte';
import Days from './cards/Days.svelte';
import Extremes from './cards/Extremes.svelte';
import Highest from './cards/Highest.svelte';
import LastYear from './cards/LastYear.svelte';
import Longest from './cards/Longest.svelte';
import Month from './cards/Month.svelte';
import Persona from './cards/Persona.svelte';
import Places from './cards/Places.svelte';
import Quickest from './cards/Quickest.svelte';
import Recap from './cards/Recap.svelte';
import RoadTrail from './cards/RoadTrail.svelte';
import Sports from './cards/Sports.svelte';
import Year from './cards/Year.svelte';
import HighestSticker from './stickers/Highest.svelte';
import LongestSticker from './stickers/Longest.svelte';
import PersonaSticker from './stickers/Persona.svelte';
import QuickestSticker from './stickers/Quickest.svelte';
import RecapSticker from './stickers/Recap.svelte';
import RoutesSticker from './stickers/Routes.svelte';
import YearSticker from './stickers/Year.svelte';

const noLongest = (s: StravaStats) => !recordsOf(s)?.far.route;
const noClimb = (s: StravaStats) => !s.highest?.route || s.highest.climb < 100;
const fewRoutes = (s: StravaStats) => recapOf(s).routes.length < 6;

const strava: WrapSource<Activity, StravaStats> = {
	id: 'strava',
	name: 'Strava',
	accept: '.zip,.csv,application/zip,text/csv',
	parse,
	compute,
	enrich: drawMaps,
	theme: { className: 'theme-strava', mark: Mark, band: 'line' },
	cards: [
		{ id: 'year', component: Year },
		{
			id: 'last-year',
			component: LastYear,
			skip: (s) => !s.last || s.last.distance < 20_000 || s.distance < 20_000
		},
		// Named places come from the map service, so these two appear once it has answered.
		{ id: 'city', component: City, skip: (s) => !s.places.length },
		{ id: 'places', component: Places, skip: (s) => s.places.length < 2 },
		{
			id: 'road-trail',
			component: RoadTrail,
			skip: (s) => {
				const { road, trail } = roadAndTrail(s);
				return road.length < 3 || trail.length < 3;
			}
		},
		{ id: 'sports', component: Sports, skip: (s) => byType(s).length < 2 },
		{ id: 'month', component: Month, skip: (s) => s.busiestMonth === null },
		{ id: 'days', component: Days },
		{ id: 'clock', component: Clock, skip: (s) => !clockOf(s) },
		{ id: 'extremes', component: Extremes, skip: (s) => !recordsOf(s) },
		{ id: 'longest', component: Longest, skip: noLongest },
		{
			id: 'highest',
			component: Highest,
			// The same activity twice in a row would be a repeat.
			skip: (s) => noClimb(s) || s.highest?.id === recordsOf(s)?.far.id
		},
		{ id: 'climb', component: Climb, skip: (s) => !heightFor(s.climb) },
		{ id: 'quickest', component: Quickest, skip: (s) => !quickRun(s)?.run.route },
		{ id: 'persona', component: Persona, skip: (s) => s.count < 5 },
		{ id: 'recap', component: Recap, skip: fewRoutes }
	],
	stickers: [
		{ id: 'year', name: 'Your year', component: YearSticker },
		{ id: 'longest', name: 'Longest', component: LongestSticker, skip: noLongest },
		{ id: 'highest', name: 'Biggest climb', component: HighestSticker, skip: noClimb },
		{
			id: 'quickest',
			name: 'Quickest',
			component: QuickestSticker,
			skip: (s) => !quickRun(s)?.run.route
		},
		{ id: 'recap', name: 'Routes and stats', component: RecapSticker, skip: fewRoutes },
		{ id: 'routes', name: 'All routes', component: RoutesSticker, skip: fewRoutes },
		{ id: 'persona', name: 'Persona', component: PersonaSticker, skip: (s) => s.count < 5 }
	]
};

export default strava;
export { readYears } from './compute';
export { NotAStravaExport } from './parse';
export type { Activity, StravaStats } from './types';
