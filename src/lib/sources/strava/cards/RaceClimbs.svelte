<!-- The top three races, each route standing up as a 3D wall shaped by its own climbs. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { topRuns } from '../facts';
	import { raceWords } from '../ui/climbs';
	import Facts from '../ui/Facts.svelte';
	import RaceTrio from '../ui/RaceTrio.svelte';

	let { stats }: CardProps<StravaStats> = $props();
	const runs = $derived(topRuns(stats.activities).list);
	const words = $derived(raceWords(stats));
</script>

<div class="bleed low"><RaceTrio {runs} /></div>
<Facts title={words.title} facts={words.facts} />
