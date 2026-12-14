<!-- The am/pm clock. White dots started before noon, orange ones after. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { clockOf } from '../facts';
	import ClockFace from '../ui/ClockFace.svelte';
	import { hourWindow, sport, startOf, timeOfDay } from '../ui/format';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const c = $derived(clockOf(stats)!);
</script>

<Sticker
	height={950}
	title="My {sport(c.sport).many} around the clock"
	line="{c.am} AM in white, {c.list.length - c.am} PM in orange"
	facts={[
		{ label: 'Earliest start', value: startOf(c.earliest) },
		{ label: 'Latest start', value: startOf(c.latest) },
		{ label: 'Average start', value: timeOfDay(c.average) },
		{ label: 'Most often', value: hourWindow(c.peak) }
	]}
>
	{#snippet art()}<g transform="translate(-72 -226)"><ClockFace clock={c} overlay /></g>{/snippet}
</Sticker>
