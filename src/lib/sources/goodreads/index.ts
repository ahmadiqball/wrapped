// Goodreads' own typefaces. Upright only: the design uses no italics.
import '@fontsource/merriweather/400.css';
import '@fontsource/merriweather/900.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '@fontsource/lato/900.css';
import './theme.css';

import type { WrapSource } from '#lib/core/types.ts';
import type { GoodreadsBook, GoodreadsStats } from './types';
import { parse } from './parse';
import { compute } from './compute';
import { loadCovers } from './covers';
import Mark from './Mark.svelte';
import Intro from './cards/Intro.svelte';
import Pages from './cards/Pages.svelte';
import Pace from './cards/Pace.svelte';
import BookOfYear from './cards/BookOfYear.svelte';
import TopFive from './cards/TopFive.svelte';
import HotTake from './cards/HotTake.svelte';
import Author from './cards/Author.svelte';
import TimeMachine from './cards/TimeMachine.svelte';
import Ratings from './cards/Ratings.svelte';
import Recap from './cards/Recap.svelte';
import LibraryCard from './cards/LibraryCard.svelte';
import Type from './cards/Type.svelte';
import { ratingLevels } from './ui/layout';
import Outro from './cards/Outro.svelte';

const goodreads: WrapSource<GoodreadsBook, GoodreadsStats> = {
	id: 'goodreads',
	name: 'Goodreads',
	accept: '.csv,text/csv',
	parse,
	compute,
	enrich: loadCovers,
	theme: { className: 'theme-goodreads', mark: Mark, band: 'bottom' },
	cards: [
		{ id: 'intro', component: Intro },
		{ id: 'pages', component: Pages, skip: (s) => s.pages.total === 0 },
		{ id: 'pace', component: Pace },
		{ id: 'book-of-the-year', component: BookOfYear, skip: (s) => s.top.length === 0 },
		{ id: 'top-5', component: TopFive, skip: (s) => s.top.length < 3 },
		{
			id: 'ratings',
			component: Ratings,
			skip: (s) => ratingLevels(s.books).reduce((n, l) => n + l.books.length, 0) < 3
		},
		{ id: 'hot-take', component: HotTake, skip: (s) => s.hotTake === null },
		{ id: 'author', component: Author, skip: (s) => s.topAuthor === null },
		{ id: 'time-machine', component: TimeMachine, skip: (s) => s.timeMachine === null },
		{ id: 'type', component: Type, skip: (s) => s.count < 3 },
		{ id: 'recap', component: Recap, skip: (s) => s.count < 2 },
		{ id: 'library-card', component: LibraryCard, skip: (s) => s.count < 2 },
		{ id: 'outro', component: Outro }
	]
};

export default goodreads;
export { readYears } from './compute';
export type { GoodreadsBook, GoodreadsStats, Tone } from './types';
