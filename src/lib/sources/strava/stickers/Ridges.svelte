<!-- The ridges edge to edge, fading into your photo, with the same numbers as the card. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import { topRuns } from '../facts';
	import { raceWords } from '../ui/climbs';
	import Facts from '../ui/Facts.svelte';
	import Ridges from '../ui/Ridges.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const words = $derived(raceWords(stats));
</script>

<div class="sticker">
	<Ridges runs={topRuns(stats.activities).list} top={20} bottom={980} height={1180} />
	<div class="words">
		<Facts title={words.title} facts={words.facts} />
		<p>Strava</p>
	</div>
</div>

<style>
	.sticker {
		width: 1080px;
		--card-muted: #fff;
		font-family: 'Inter Tight Variable', Arial, sans-serif;
		color: #fff;
	}
	.words {
		margin-top: -40px;
		padding: 0 72px 40px;
		text-shadow:
			0 0 28px rgb(0 0 0 / 0.55),
			0 0 10px rgb(0 0 0 / 0.5),
			0 1px 3px rgb(0 0 0 / 0.6);
	}
	/* Thin small print gets lost on a busy photo. */
	.words :global(dt) {
		font-weight: 500;
	}
	p {
		margin-top: 28px;
		font-size: 25px;
		font-weight: 700;
		color: #ff6a2b;
	}
</style>
