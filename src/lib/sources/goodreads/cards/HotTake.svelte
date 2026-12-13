<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { GoodreadsStats } from '../types';
	import Cover from '../ui/Cover.svelte';
	import Star from '../ui/Star.svelte';
	import { look } from '../ui/look';
	import Backdrop from '../ui/Backdrop.svelte';

	let { stats }: CardProps<GoodreadsStats> = $props();
	// skip() guarantees a hot take.
	const t = $derived(stats.hotTake!);
	const lower = $derived(t.diff < 0);
	const l = $derived(look(stats, [t.book]));
</script>

<div class="hot" style:--accent={l.accent}>
	<Backdrop look={l} />

	<p class="label" data-enter>Hot take</p>

	<h2 class="headline" data-enter style="--enter-i: 1">You vs.<br /><em>everyone</em></h2>

	<div class="book" data-enter style="--enter-i: 2">
		<Cover book={t.book} covers={stats.covers} width={250} tilt={-4} />
		<div>
			<p class="title clamp-2">{t.book.shortTitle}</p>
			<p class="author clamp-1">{t.book.author}</p>
		</div>
	</div>

	<div class="duel" data-enter style="--enter-i: 3">
		<div class="side">
			<span class="k">you</span>
			<span class="v you">{t.mine}<Star /></span>
		</div>
		<span class="vs">vs</span>
		<div class="side">
			<span class="k">everyone</span>
			<span class="v">{t.everyone.toFixed(2)}<Star /></span>
		</div>
	</div>

	<p class="caption" data-enter style="--enter-i: 4">
		{lower ? 'Brave.' : 'Generous.'}
		{Math.abs(t.diff).toFixed(2)} stars {lower ? 'below' : 'above'} the crowd.
	</p>
</div>

<style>
	.hot {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 40px;
	}

	.book {
		display: flex;
		align-items: center;
		gap: 44px;
	}

	.book :global(.cover) {
		box-shadow: 0 40px 70px -24px rgb(0 0 0 / 0.7);
	}

	.title {
		font: 900 60px/1.05 var(--font-ui);
		letter-spacing: -0.02em;
	}

	.author {
		margin-top: 14px;
		font: 700 34px/1.1 var(--font-ui);
		color: var(--soft);
	}

	.duel {
		display: flex;
		align-items: flex-end;
		gap: 40px;
		padding-top: 36px;
		border-top: 2px solid var(--line);
	}

	.side {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.k {
		font: 900 26px/1 var(--font-ui);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		color: var(--card-muted);
	}

	.v {
		font: 900 150px/0.85 var(--font-ui);
		letter-spacing: -0.04em;
	}

	.v :global(.star) {
		width: 0.4em;
		height: 0.4em;
	}

	.you {
		color: var(--accent);
	}

	.vs {
		padding-bottom: 20px;
		font: 400 48px/1 var(--font-display);
		color: var(--card-muted);
	}
</style>
