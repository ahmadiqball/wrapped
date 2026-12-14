<!-- The year's records with their route shapes. -->
<script lang="ts">
	import type { StravaStats } from '../types';
	import Records from '../ui/Records.svelte';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
</script>

<Sticker title="My {stats.year} extremes">
	{#snippet block()}<Records {stats} />{/snippet}
</Sticker>
