// Everything runs in the browser (parsing, stats, rendering, export), so every page is
// prerendered to static files: no server code, nothing that could ever see a user's data.
export const prerender = true;
