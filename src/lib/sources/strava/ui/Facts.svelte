<!-- The one block of words every card shares: a title, a short line, and up to four numbers. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Fact } from './fact';

	interface Props {
		title: string;
		line?: string;
		facts?: Fact[];
		/** Map or data credit, in the smallest print. */
		credit?: string;
		/** Quiet text at the right of the title. */
		aside?: string;
		extra?: Snippet;
	}

	let { title, line, facts = [], credit, aside, extra }: Props = $props();

	// Names people gave their activities can be any length.
	const size = $derived(title.length > 60 ? 34 : title.length > 38 ? 38 : 46);
</script>

<div class="facts">
	<div class="head" data-enter>
		<h1 style:font-size="{size}px">{title}</h1>
		{#if aside}<span>{aside}</span>{/if}
	</div>
	{#if line || extra}
		<p data-enter style="--enter-i: 1">{line}{@render extra?.()}</p>
	{/if}
	{#if facts.length}
		<dl class:many={facts.length > 4}>
			{#each facts as f, i (f.label)}
				<div
					data-enter
					style="--enter-i: {2 + (i % 4)}"
					style:grid-column-start={f.first ? 1 : null}
					class:wide={f.value.length > 12 && facts.length < 4}
				>
					<dt>
						{f.label}
					</dt>
					<dd>{f.value}</dd>
				</div>
			{/each}
		</dl>
	{/if}
</div>
{#if credit}<small>{credit}</small>{/if}

<style>
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 32px;
	}
	h1 {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.head span,
	p,
	dt {
		font-size: 27px;
		font-weight: 400;
		line-height: 1.25;
		color: var(--card-muted);
	}
	.head span {
		flex: none;
	}
	p {
		margin-top: 6px;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		row-gap: 38px;
		margin-top: 30px;
	}
	.many {
		margin-top: 48px;
	}
	.wide {
		grid-column: span 2;
	}
	dt {
		display: flex;
		align-items: center;
		white-space: nowrap;
	}
	dd {
		margin-top: 4px;
		font-size: 40px;
		font-weight: 500;
		line-height: 1.2;
		letter-spacing: -0.015em;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	/* Just under the footer line, still inside the part Instagram leaves free. */
	small {
		position: absolute;
		left: 0;
		top: calc(100% + 72px);
		font-size: 17px;
		line-height: 1.2;
		color: rgb(255 255 255 / 0.5);
		white-space: nowrap;
	}
</style>
