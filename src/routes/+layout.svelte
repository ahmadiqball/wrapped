<script lang="ts">
	import './layout.css';
	import { asset } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<!-- Real files, not only an SVG: Safari, home screens and search engines want these. -->
	<link rel="icon" href={asset('favicon.ico')} sizes="32x32" />
	<link rel="icon" href={asset('favicon.svg')} type="image/svg+xml" />
	<link rel="apple-touch-icon" href={asset('apple-touch-icon.png')} />
</svelte:head>

{@render children()}

<footer class="muted mx-auto max-w-6xl px-5 pt-2 pb-10 text-center text-sm sm:px-8">
	Made by
	<a class="link" href="https://ahmadiqball.com" target="_blank" rel="noopener">ahmadiqball.com</a>
	· Runs in your browser, nothing is uploaded.
</footer>
