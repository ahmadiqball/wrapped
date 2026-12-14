<!-- One activity on its own real map: mountains when it was hilly, else 3D streets. -->
<script lang="ts">
	import type { Activity } from '../types';
	import { isHilly } from '../facts';
	import { MAP_CREDIT, TERRAIN_CREDIT } from '../maps/tiles';
	import type { Fact } from './fact';
	import Facts from './Facts.svelte';
	import { dayOf, startOf } from './format';
	import Scene from './Scene.svelte';
	import { MAP } from './shades';

	interface Props {
		activity: Activity;
		map: string | undefined;
		title: string;
		/** What this one was, e.g. "Your longest run". */
		what: string;
		facts: Fact[];
	}

	let { activity, map, title, what, facts }: Props = $props();
	const credit = $derived(isHilly(activity) ? TERRAIN_CREDIT : MAP_CREDIT);
</script>

<Scene src={map} routes={[activity]} shade={MAP} />
<Facts
	{title}
	line="{what}. {dayOf(activity.start)}, {startOf(activity)}"
	{facts}
	credit={map && credit}
/>
