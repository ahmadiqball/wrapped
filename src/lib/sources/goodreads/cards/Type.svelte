<!-- A playful reader type, with the number behind it and the books that prove it. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import Backdrop from '../ui/Backdrop.svelte';
	import { fitFont } from '../ui/layout';
	import { look } from '../ui/look';
	import { readerType } from '../ui/type';

	let { stats }: CardProps<GoodreadsStats> = $props();

	const t = $derived(readerType(stats));
	const word = $derived(t.name.replace(/^The /, ''));
	const l = $derived(look(stats, t.proof.length ? t.proof : stats.top.slice(0, 3)));
	const TILTS = [-9, 0, 9];
</script>

<div class="type" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Your reader type</p>

	<h2 class="headline" data-enter style="--enter-i: 1">
		The<br /><em style:font-size="{fitFont(word, 936, 170, 0.62)}px">{word}</em>
	</h2>

	<div class="proof" data-enter style="--enter-i: 2">
		{#each t.proof as book, i (book.title)}
			<span class="slot" style:translate="0 {Math.abs(i - (t.proof.length - 1) / 2) * 34}px">
				<Cover
					{book}
					covers={stats.covers}
					width={230}
					tilt={TILTS[t.proof.length === 1 ? 1 : i * (2 / Math.max(1, t.proof.length - 1))]}
				/>
			</span>
		{/each}
	</div>

	<p class="caption" data-enter style="--enter-i: 3">{t.why}</p>
</div>

<style>
	.type {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 56px;
		text-align: center;
	}

	.headline {
		font-size: 96px;
	}

	.headline em {
		display: block;
		margin-top: 10px;
		line-height: 1;
	}

	.proof {
		display: flex;
		justify-content: center;
	}

	.slot {
		margin: 0 -26px;
	}

	.caption {
		max-width: 860px;
		text-wrap: balance;
	}
</style>
