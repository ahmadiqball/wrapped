<!-- Where someone sits between five pairs of opposites. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { scales } from '../persona';

	let { stats }: { stats: StravaStats } = $props();
</script>

<ul>
	{#each scales(stats) as s, i (s.from)}
		<li data-enter style="--enter-i: {i + 2}">
			<span class:on={s.at < 0.5}>{s.from}</span>
			<span class:on={s.at >= 0.5}>{s.to}</span>
			<i><b style:left="{s.at * 100}%"></b></i>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: grid;
		gap: 62px;
	}
	li {
		display: grid;
		grid-template-columns: 1fr auto;
		row-gap: 24px;
		font-size: 30px;
		line-height: 1.2;
		color: var(--off, rgb(255 255 255 / 0.72));
	}
	.on {
		font-weight: 500;
		color: #fff;
	}
	i {
		position: relative;
		grid-column: span 2;
		height: 4px;
		margin: 0 14px;
		border-radius: 2px;
		background: rgb(255 255 255 / 0.3);
	}
	b {
		position: absolute;
		top: -12px;
		width: 28px;
		height: 28px;
		margin-left: -14px;
		border-radius: 50%;
		background: var(--st-orange);
		box-shadow: 0 0 0 6px rgb(9 9 12 / 0.5);
	}
</style>
