<!-- Title, description and the card shown when a page is shared in a chat or on social media. -->
<script lang="ts">
	import { page } from '$app/state';
	import type { asset } from '$app/paths';
	import { SITE_CREDIT } from '#lib/core/canvas.ts';

	interface Props {
		title: string;
		description: string;
		image: Parameters<typeof asset>[0];
		/** What the share image shows, for people who can't see it. */
		alt: string;
	}

	let { title, description, image, alt }: Props = $props();

	// Crawlers need full addresses, and these pages are built ahead without knowing their host.
	const site = `https://${SITE_CREDIT}`;
	const url = $derived(site + page.url.pathname);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Wrapped for anything" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content="{site}/{image}" />
	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={alt} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
