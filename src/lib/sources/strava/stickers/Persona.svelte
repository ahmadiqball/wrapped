<script lang="ts">
	import type { StravaStats } from '../types';
	import { personas } from '../persona';
	import Scales from '../ui/Scales.svelte';
	import Sticker from '../ui/Sticker.svelte';

	let { stats }: { stats: StravaStats } = $props();
	const p = $derived(personas(stats)[0]);
	// On your own photo it's you talking.
	const why = $derived(p.why.replace(/\bYou\b/g, 'I').replace(/\byour\b/g, 'my'));
</script>

<Sticker title={p.name} line={why}>
	{#snippet block()}<Scales {stats} />{/snippet}
</Sticker>
