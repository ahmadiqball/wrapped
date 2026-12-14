<!-- The same races as mountain ridges, one in front of the other, with the photo showing through. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import { topRuns } from '../facts';
	import { raceWords } from '../ui/climbs';
	import Facts from '../ui/Facts.svelte';
	import { photos } from '../ui/look';
	import Ridges from '../ui/Ridges.svelte';
	import Scene from '../ui/Scene.svelte';

	let { stats }: CardProps<StravaStats> = $props();
	const words = $derived(raceWords(stats));
</script>

<Scene
	src={photos.mist}
	shade={[
		[0.25, 0],
		[0.3, 30],
		[0.55, 48],
		[0.9, 66],
		[0.96, 100]
	]}
/>
<div class="bleed low">
	<Ridges runs={topRuns(stats.activities).list} top={230} bottom={1090} height={1330} />
</div>
<Facts title={words.title} facts={words.facts} />
