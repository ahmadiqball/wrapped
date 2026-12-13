<!--
	A book cover at a given width (2:3). Uses the inlined Open Library cover when there is one,
	otherwise a cloth library binding with the title set in type.
-->
<script lang="ts">
	import type { BookRef } from '../types';

	interface Props {
		book: BookRef;
		covers: Record<string, string>;
		width: number;
		tilt?: number;
	}

	let { book, covers, width, tilt = 0 }: Props = $props();

	const src = $derived(book.isbn13 ? covers[book.isbn13] : undefined);
	const height = $derived(Math.round(width * 1.5));

	// Placeholder bindings in Goodreads colours: brown, green, author brown, teal, ink.
	const CLOTH = ['#382110', '#3f8363', '#825445', '#00635d', '#1e1915'];
	const cloth = $derived(
		CLOTH[[...book.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % CLOTH.length]
	);
</script>

<div
	class="cover"
	style:width="{width}px"
	style:height="{height}px"
	style:--w={width}
	style:transform={tilt ? `rotate(${tilt}deg)` : undefined}
>
	{#if src}
		<img {src} alt="" {width} {height} />
	{:else}
		<div class="binding" style:--cloth={cloth}>
			<span class="title">{book.shortTitle}</span>
			<span class="rule"></span>
			<span class="author">{book.author}</span>
		</div>
	{/if}
</div>

<style>
	.cover {
		position: relative;
		flex: none;
		border-radius: max(6px, calc(var(--w) * 0.07px));
		overflow: hidden;
		box-shadow:
			0 calc(var(--w) * 0.06px) calc(var(--w) * 0.12px) calc(var(--w) * -0.03px) rgb(30 25 21 / 0.4),
			0 0 0 1px rgb(30 25 21 / 0.08);
		background: var(--gr-sand, #ebe2d7);
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.binding {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: calc(var(--w) * 0.05px);
		padding: calc(var(--w) * 0.1px);
		background:
			linear-gradient(90deg, rgb(0 0 0 / 0.25), transparent 8%, transparent 92%, rgb(0 0 0 / 0.15)),
			var(--cloth);
		color: #faf8f6;
		text-align: center;
	}

	.title {
		font-family: var(--font-display);
		font-size: calc(var(--w) * 0.12px);
		font-weight: 900;
		line-height: 1.1;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 4;
		line-clamp: 4;
		overflow: hidden;
	}

	.rule {
		align-self: center;
		width: 40%;
		height: max(1px, calc(var(--w) * 0.008px));
		background: currentColor;
		opacity: 0.7;
	}

	.author {
		font-family: var(--font-data);
		font-size: calc(var(--w) * 0.075px);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		opacity: 0.85;
	}
</style>
