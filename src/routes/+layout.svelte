<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<footer class="muted mx-auto max-w-6xl px-5 pt-2 pb-10 text-center text-sm sm:px-8">
	Made by
	<a class="link" href="https://ahmadiqball.com" target="_blank" rel="noopener">ahmadiqball.com</a>
	· Runs in your browser, nothing is uploaded.
</footer>
