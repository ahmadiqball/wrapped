<!-- Your movie week: films per weekday, your longest run of days, and your biggest day. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { LetterboxdStats } from '../types';
	import Backdrop from '../ui/Backdrop.svelte';
	import Poster from '../ui/Poster.svelte';
	import { dayMonth, words } from '../ui/derive';

	let { stats }: CardProps<LetterboxdStats> = $props();

	const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
	const peak = $derived(stats.busiestWeekday ?? 0);
	const most = $derived(Math.max(1, ...stats.weekdays));
	const day = $derived(stats.busiestDay);
	const weekend = $derived(peak >= 5);
</script>

<Backdrop {stats} />

<div class="week">
	<p class="label" data-enter>Your movie week</p>
	<h1 class="head" data-enter style="--enter-i: 1">
		{DAYS[peak]}s are for film.
	</h1>

	<div class="bars" data-enter style="--enter-i: 2">
		{#each stats.weekdays as n, i (i)}
			<div class="col">
				<span class="n">{n}</span>
				<span class="bar" class:peak={i === peak} style:height="{Math.max(2, (n / most) * 100)}%"
				></span>
				<span class="d" class:peak={i === peak}>{DAYS[i][0]}</span>
			</div>
		{/each}
	</div>

	<div class="facts" data-enter style="--enter-i: 3">
		{#if stats.streak}
			<div class="fact">
				<b class="o">{stats.streak.days}</b>
				<p class="meta">
					days in a row with a film,<br />{dayMonth(stats.streak.start)} to {dayMonth(
						stats.streak.end
					)}.
				</p>
			</div>
		{/if}
		{#if day}
			<div class="fact">
				<span class="dots">
					{#each day.films.slice(0, 4) as f (f.key)}
						<Poster
							{stats}
							film={f}
							class="round"
							label={false}
							style="width: 96px; height: 96px"
						/>
					{/each}
				</span>
				<p class="meta">
					<b>{words(day.films.length)} films</b> on {dayMonth(day.date)}. Your biggest day.
				</p>
			</div>
		{:else if !stats.streak}
			<p class="meta">
				{weekend ? 'Weekends are when the films come out.' : 'A weeknight film habit.'}
			</p>
		{/if}
	</div>
</div>

<style>
	.week {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 52px;
		text-align: center;
	}

	.bars {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 18px;
		width: 100%;
		height: 520px;
	}

	.col {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		gap: 14px;
	}

	.n {
		font: 800 36px/1 var(--font-display);
		color: var(--card-muted);
	}

	.bar {
		width: 100%;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.26);
	}

	.bar.peak {
		background: var(--lb-green);
	}

	.d {
		font: 800 34px/1 var(--font-display);
		color: var(--card-muted);
	}

	.d.peak {
		color: var(--lb-green);
	}

	.facts {
		display: flex;
		flex-direction: column;
		gap: 30px;
		width: 100%;
	}

	.fact {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 28px;
		text-align: left;
	}

	.fact b.o {
		font: 800 120px/1 var(--font-display);
		color: var(--lb-orange);
	}

	.fact .meta {
		font-size: 36px;
	}

	.dots {
		display: flex;
	}

	.dots :global(.round) {
		margin-right: -22px;
		border-radius: 50%;
		box-shadow: 0 0 0 5px #14181c;
	}
</style>
