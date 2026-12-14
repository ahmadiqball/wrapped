<!-- One dot per activity on a 24-hour clock, midnight on top; further out means more km. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { clockOf } from '../facts';
	import ClockFace from '../ui/ClockFace.svelte';
	import Facts from '../ui/Facts.svelte';
	import { hourWindow, sport, startOf, timeOfDay } from '../ui/format';
	import { photos } from '../ui/look';
	import Scene from '../ui/Scene.svelte';

	let { stats }: CardProps<StravaStats> = $props();

	const c = $derived(clockOf(stats)!);
	const words = $derived(sport(c.sport));
</script>

<Scene
	src={photos.tower}
	brightness={0.8}
	shade={[
		[0.85, 0],
		[0.78, 20],
		[0.78, 55],
		[0.95, 72],
		[0.98, 100]
	]}
/>
<svg class="bleed" viewBox="0 0 1080 1920" width="1080" height="1920"><ClockFace clock={c} /></svg>
<Facts
	title="Your {words.many} around the clock"
	facts={[
		{ label: 'Earliest start', value: startOf(c.earliest) },
		{ label: 'Latest start', value: startOf(c.latest) },
		{ label: 'Average start', value: timeOfDay(c.average) },
		{ label: 'Most often', value: hourWindow(c.peak) }
	]}
>
	{#snippet extra()}
		One dot per {words.one}, further out means more km.
		<b>{c.am} AM</b>, <b class="orange">{c.list.length - c.am} PM</b>
	{/snippet}
</Facts>

<style>
	b {
		font-weight: 500;
		color: #fff;
	}
	.orange {
		color: var(--st-orange);
	}
</style>
