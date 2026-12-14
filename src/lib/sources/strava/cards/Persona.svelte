<!-- Who you were this year: a persona with its reason, and where you sit on five scales. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { personas, scales } from '../persona';
	import Facts from '../ui/Facts.svelte';
	import { photosFor } from '../ui/look';
	import Scene from '../ui/Scene.svelte';

	let { stats, year }: CardProps<StravaStats> = $props();
	const all = $derived(personas(stats));
	const also = $derived(all.slice(1, 3).map((p) => p.name.replace(/^The /, '')));
</script>

<Scene
	src={photosFor(stats).persona}
	shade={[
		[0.66, 0],
		[0.6, 25],
		[0.68, 50],
		[0.9, 66],
		[0.95, 80],
		[0.85, 100]
	]}
/>
<ul>
	{#each scales(stats) as s, i (s.from)}
		<li data-enter style="--enter-i: {i + 2}">
			<span class:on={s.at < 0.5}>{s.from}</span>
			<span class:on={s.at >= 0.5}>{s.to}</span>
			<i><b style:left="{s.at * 100}%"></b></i>
		</li>
	{/each}
</ul>
<Facts title={all[0].name} line={all[0].why} aside="Your {year} persona">
	{#snippet extra()}
		{#if also.length}<br />Also a bit of: {also.join(', ')}{/if}
	{/snippet}
</Facts>

<style>
	ul {
		position: absolute;
		top: calc(400px - var(--body-top));
		left: 0;
		right: 0;
		display: grid;
		gap: 62px;
	}
	li {
		display: grid;
		grid-template-columns: 1fr auto;
		row-gap: 24px;
		font-size: 30px;
		line-height: 1.2;
		color: rgb(255 255 255 / 0.72);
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
