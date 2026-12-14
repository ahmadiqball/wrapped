<!-- The year as twelve little calendars; brighter days had more time moving. -->
<script lang="ts">
	import type { CardProps } from '#lib/core/types.ts';
	import type { StravaStats } from '../types';
	import Facts from '../ui/Facts.svelte';
	import { dayOf, DAYS, MONTHS } from '../ui/format';

	let { stats, year }: CardProps<StravaStats> = $props();

	const hoursPerDay = $derived.by(() => {
		const out: Record<string, number> = {};
		for (const a of stats.activities) {
			const day = a.start.slice(0, 10);
			out[day] = (out[day] ?? 0) + a.moving / 3600;
		}
		return out;
	});
	// A year still under way stops at its last activity instead of showing weeks of nothing.
	const lastDay = $derived(stats.activities[stats.activities.length - 1]?.start.slice(0, 10) ?? '');
	const months = $derived(
		MONTHS.map((name, m) => {
			const first = (new Date(Date.UTC(year, m, 1)).getUTCDay() + 6) % 7;
			const length = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
			const days = Array.from({ length }, (_, d) => {
				const key = `${year}-${String(m + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`;
				return { key, level: level(hoursPerDay[key]), ahead: m === 11 && key > lastDay };
			});
			return { name: name.slice(0, 3), first, days };
		})
	);
	function level(h: number | undefined): string {
		if (!h) return '';
		return h < 0.75 ? 'a' : h < 1.5 ? 'b' : h < 4 ? 'c' : 'd';
	}
</script>

<div class="year">
	{#each months as m, i (m.name)}
		<div data-enter style="--enter-i: {i / 2}">
			<p>{m.name}</p>
			<div class="days">
				{#each m.days as d, j (d.key)}
					<i class={d.level} class:ahead={d.ahead} style:grid-column={j === 0 ? m.first + 1 : null}
					></i>
				{/each}
			</div>
		</div>
	{/each}
</div>
<Facts
	title="{stats.activeDays} active days"
	line="Brighter means more time moving"
	facts={[
		...(stats.streak
			? [
					{ label: 'Longest streak', value: `${stats.streak.days} days` },
					{ label: 'Starting', value: dayOf(stats.streak.start, true) }
				]
			: []),
		...(stats.busiestWeekday === null
			? []
			: [{ label: 'Busiest day', value: DAYS[stats.busiestWeekday] }])
	]}
/>

<style>
	.year {
		position: absolute;
		top: calc(256px - var(--body-top));
		left: 0;
		right: 0;
		display: grid;
		grid-template-columns: repeat(3, 260px);
		justify-content: space-between;
		row-gap: 16px;
	}
	.year > div {
		height: 216px;
	}
	p {
		font-size: 24px;
		line-height: 1;
		color: var(--card-muted);
	}
	.days {
		display: grid;
		grid-template-columns: repeat(7, 32px);
		grid-auto-rows: 25px;
		gap: 5px 6px;
		margin-top: 10px;
	}
	i {
		border-radius: 5px;
		background: rgb(255 255 255 / 0.08);
	}
	.a {
		background: #7a3416;
	}
	.b {
		background: #bb4c1c;
	}
	.c {
		background: var(--st-orange);
	}
	.d {
		background: #ffc9ab;
	}
	.ahead {
		visibility: hidden;
	}
</style>
