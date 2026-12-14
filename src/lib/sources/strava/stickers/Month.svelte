<!-- The twelve months, the biggest in orange. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { MONTHS } from '../ui/format';
	import MonthBars from '../ui/MonthBars.svelte';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
</script>

<Sticker title={MONTHS[stats.busiestMonth ?? 0]} line="My biggest month of {stats.year}">
	{#snippet block()}<MonthBars {stats} tall={420} />{/snippet}
</Sticker>
