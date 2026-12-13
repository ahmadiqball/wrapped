// Inter Tight, close to Letterboxd's own (licensed) Graphik. Upright only.
import '@fontsource-variable/inter-tight';
import './theme.css';

import type { WrapSource } from '#lib/core/types.ts';
import type { DiaryEntry, LetterboxdStats } from './types';
import { parse } from './parse';
import { compute } from './compute';
import { loadFilms } from './films';
import { hoursWatched, topDirector } from './ui/derive';
import Mark from './Mark.svelte';
import Intro from './cards/Intro.svelte';
import FilmOfYear from './cards/FilmOfYear.svelte';
import TopFive from './cards/TopFive.svelte';
import Months from './cards/Months.svelte';
import Hours from './cards/Hours.svelte';
import OnRepeat from './cards/OnRepeat.svelte';
import Director from './cards/Director.svelte';
import Decades from './cards/Decades.svelte';
import Outro from './cards/Outro.svelte';

const letterboxd: WrapSource<DiaryEntry, LetterboxdStats> = {
	id: 'letterboxd',
	name: 'Letterboxd',
	accept: '.zip,.csv,application/zip,text/csv',
	parse,
	compute,
	enrich: loadFilms,
	theme: { className: 'theme-letterboxd', mark: Mark, band: 'bottom' },
	cards: [
		{ id: 'intro', component: Intro },
		{ id: 'film-of-the-year', component: FilmOfYear, skip: (s) => s.top.length === 0 },
		{ id: 'top-5', component: TopFive, skip: (s) => s.top.length < 3 },
		{ id: 'months', component: Months, skip: (s) => s.busiestMonth === null },
		// These two need runtimes and directors, so they appear once film details have loaded.
		{ id: 'hours', component: Hours, skip: (s) => hoursWatched(s) === null },
		{ id: 'director', component: Director, skip: (s) => topDirector(s) === null },
		{ id: 'on-repeat', component: OnRepeat, skip: (s) => s.mostWatched === null },
		{ id: 'decades', component: Decades, skip: (s) => s.decades.length < 2 },
		{ id: 'outro', component: Outro }
	]
};

export default letterboxd;
export { readYears } from './compute';
export { NotALetterboxdExport } from './parse';
export type { DiaryEntry, LetterboxdStats } from './types';
