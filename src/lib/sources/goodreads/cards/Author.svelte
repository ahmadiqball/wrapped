<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import CoverFan from '../ui/CoverFan.svelte';
	import { fitFont, fmt } from '../ui/layout';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats }: CardProps<GoodreadsStats> = $props();

	// skip() guarantees an author with two or more books.
	const top = $derived(stats.topAuthor!);
	const shown = $derived(top.books.slice(0, 5));
	const pages = $derived(top.books.reduce((s, b) => s + (b.pages ?? 0), 0));
	const l = $derived(look(stats, shown));

	// Long names go over two lines, split at the space that best balances them
	// ("Ursula K." / "Le Guin", not "Ursula K. Le" / "Guin").
	const lines = $derived.by(() => {
		const name = top.name;
		if (fitFont(name, 936, 130, 0.62) >= 110) return [name];
		let best: string[] = [name];
		let bestLen = name.length;
		for (let i = name.indexOf(' '); i > 0; i = name.indexOf(' ', i + 1)) {
			const pair = [name.slice(0, i), name.slice(i + 1)];
			const longest = Math.max(...pair.map((l) => l.length));
			if (longest < bestLen) [best, bestLen] = [pair, longest];
		}
		return best;
	});
	const size = $derived(Math.min(...lines.map((l) => fitFont(l, 936, 130, 0.62))));
</script>

<div class="author" style:--accent={l.accent}>
	<Backdrop look={l} />

	<div class="fan" data-enter>
		<CoverFan books={shown} covers={stats.covers} width={240} step={9} />
	</div>

	<div class="text">
		<p class="label" data-enter style="--enter-i: 1">Your most-read author</p>
		<h2 class="name" data-enter style="--enter-i: 2" style:font-size="{size}px">
			{#each lines as line, i (i)}<span>{line}</span>{/each}
		</h2>
		<p class="caption" data-enter style="--enter-i: 3">
			{top.books.length} books{#if pages > 0}, {fmt(pages)} pages{/if}. You couldn't stop.
		</p>
	</div>
</div>

<style>
	.author {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 64px;
		text-align: center;
	}

	.text {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 28px;
	}

	.name {
		display: flex;
		flex-direction: column;
		font-family: var(--font-display);
		font-weight: 900;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}
</style>
