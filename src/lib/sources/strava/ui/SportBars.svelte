<!-- Time per sport as thin bars, up to seven. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { byType } from '../facts';
	import { hours, typeName } from './format';

	let { stats }: { stats: StravaStats } = $props();
	const shown = $derived(byType(stats).slice(0, 7));
	const top = $derived(shown[0]);
</script>

<ul class="chart">
	{#each shown as t, i (t.type)}
		<li data-enter style="--enter-i: {i}">
			<span class="name">{typeName(t.type)}</span>
			<span class="much">
				{t.count}
				{t.count === 1 ? 'time' : 'times'}, <b>{hours(t.moving)}</b>
			</span>
			<i class:first={i === 0} style:width="{Math.max(1.2, (t.moving / top.moving) * 100)}%"></i>
		</li>
	{/each}
</ul>

<style>
	.chart {
		display: grid;
		gap: 40px;
	}
	li {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
	}
	.name {
		font-size: 34px;
		font-weight: 500;
	}
	.much {
		font-size: 27px;
		color: var(--card-muted);
	}
	b {
		font-weight: 500;
		color: #fff;
	}
	i {
		grid-column: span 2;
		height: 12px;
		margin-top: 14px;
		border-radius: 0 4px 4px 0;
		background: #c9ced9;
	}
	.first {
		background: var(--st-orange);
	}
</style>
