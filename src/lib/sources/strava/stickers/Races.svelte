<!-- The top three races as 3D walls, all on one picture, with the same numbers as the card. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { topRuns } from '../facts';
	import { raceWords } from '../ui/climbs';
	import Facts from '../ui/Facts.svelte';
	import RaceTrio from '../ui/RaceTrio.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const words = $derived(raceWords(stats));
</script>

<div class="sticker">
	<!-- The card leaves room above the first race; here there's no need. -->
	<div class="races"><RaceTrio runs={topRuns(stats.activities).list} /></div>
	<Facts title={words.title} facts={words.facts} />
	<p>Strava</p>
</div>

<style>
	.sticker {
		position: relative;
		box-sizing: border-box;
		width: 1080px;
		padding: 1100px 72px 40px;
		--card-muted: #fff;
		font-family: 'Inter Tight Variable', Arial, sans-serif;
		color: #fff;
		text-shadow:
			0 0 28px rgb(0 0 0 / 0.55),
			0 0 10px rgb(0 0 0 / 0.5),
			0 1px 3px rgb(0 0 0 / 0.6);
	}
	.races {
		position: absolute;
		top: -170px;
		left: 0;
		width: 1080px;
	}
	/* Thin small print gets lost on a busy photo. */
	.sticker :global(dt) {
		font-weight: 500;
	}
	p {
		margin-top: 28px;
		font-size: 25px;
		font-weight: 700;
		color: #ff6a2b;
	}
</style>
