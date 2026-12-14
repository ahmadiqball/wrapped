<!-- Time moving per month, the biggest in orange. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { hours, MONTHS } from './format';

	/** `tall`: the biggest bar, in px. */
	let { stats, tall }: { stats: StravaStats; tall: number } = $props();
	const m = $derived(stats.busiestMonth ?? 0);
	const top = $derived(stats.months[m]);
</script>

<div class="bars">
	{#each stats.months as v, i (i)}
		<div data-enter style="--enter-i: {i / 3}">
			{#if i === m}<b>{hours(v)}</b>{/if}
			<i class:peak={i === m} style:height="{Math.max(6, (v / top) * tall)}px"></i>
			<span class:on={i === m}>{MONTHS[i][0]}</span>
		</div>
	{/each}
</div>

<style>
	.bars {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		align-items: end;
	}
	.bars div {
		display: grid;
		justify-items: center;
		gap: 12px;
	}
	i {
		width: 52px;
		border-radius: 6px 6px 0 0;
		background: rgb(255 255 255 / 0.68);
	}
	.peak {
		background: var(--st-orange);
	}
	b {
		font-size: 28px;
		font-weight: 600;
		white-space: nowrap;
	}
	span {
		font-size: 24px;
		line-height: 1;
		color: var(--card-muted);
	}
	.on {
		font-weight: 700;
		color: #fff;
	}
</style>
