// Config for the design-loop capture tools (~/.claude/skills/design-loop/tools/ui.mjs).
// Run against the production build: pnpm build && pnpm preview --port 4199 --host 127.0.0.1
export default {
	baseUrl: process.env.BASE_URL || 'http://127.0.0.1:4199',
	// every screen worth checking: [name, path]. The ?sample pages load a sample file, so they
	// show the deck view (and fetch real covers and posters from Open Library and Wikipedia).
	pages: [
		['home', '/'],
		['goodreads', '/goodreads'],
		['letterboxd', '/letterboxd'],
		['goodreads-deck', '/goodreads?sample'],
		['letterboxd-deck', '/letterboxd?sample']
	],
	widths: [390, 820, 1280],
	out: '.design-loop',
	settle: 6000, // decks fill in covers and posters as they arrive
	webgl: false,
	apiPattern: '**/api.php**',
	ignoreTiny: [],
	// No accounts or backend: everything runs in the browser.
	async setup() {}
};
