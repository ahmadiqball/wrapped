<!-- C: hours of film as one big green dot, with the longest and shortest films beside it. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { extremes, fmt, hoursWatched, runtime, words } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();
	const hours = $derived(hoursWatched(stats) ?? 0);
	const days = $derived(Math.round(hours / 24));
	const ends = $derived(extremes(stats));
</script>

<Backdrop {stats} />

<div class="stat big moves centred" data-enter>
	<b>{fmt(hours)}</b><small>hours</small>
</div>

<h1 class="head" data-enter style="--enter-i: 1">
	{#if days >= 2}
		That's {words(days)} whole days of film.
	{:else}
		That's a day and a bit of film.
	{/if}
</h1>

{#if ends}
	<div class="ends" data-enter style="--enter-i: 2">
		{#each [['Longest', ends.longest], ['Shortest', ends.shortest]] as const as [word, f] (word)}
			<div class="end">
				<Poster {stats} film={f} class="round" label={false} style="width: 150px; height: 150px" />
				<p class="meta">
					{word}<br /><b>{f.name}</b><br />{runtime(stats, f)} min
				</p>
			</div>
		{/each}
	</div>
{/if}

<style>
	.big {
		width: 560px;
		height: 560px;
		font-size: 230px;
		background: var(--lb-green);
	}

	:global(.animate) .big {
		animation: lb-bob 2.6s ease-in-out infinite alternate;
	}

	.head {
		font-size: 92px;
		line-height: 1;
	}

	.ends {
		display: flex;
		gap: 40px;
		text-align: left;
	}

	.end {
		display: flex;
		align-items: center;
		gap: 24px;
		width: 448px;
	}

	.end .meta {
		font-size: 32px;
	}
</style>
