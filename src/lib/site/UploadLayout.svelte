<script lang="ts">
	import type { Snippet } from 'svelte';
	import Phone from './Phone.svelte';

	interface Props {
		/** The heading, with the last word picked out, e.g. ['Your year on', 'Goodreads.']. */
		title: [string, string];
		lede: string;
		frames: { src: string; alt: string }[];
		steps: Snippet;
		action: Snippet;
		/**
		 * A row of sample cards under the heading, in place of the phone. The file picker then
		 * comes before the steps, for people coming back with their file.
		 */
		samples?: Snippet;
	}

	let { title, lede, frames, steps, action, samples }: Props = $props();
</script>

{#if samples}
	<div class="flex flex-col gap-7">
		<div class="flex flex-col gap-3">
			<h1 class="leading-[0.95] font-bold tracking-[-0.04em]">
				{title[0]}<br /><span class="text-coral">{title[1]}</span>
			</h1>
			<p class="muted text-lg leading-snug">{lede}</p>
		</div>
		<section class="flex flex-col gap-4">{@render samples()}</section>
		<div class="split">
			<section class="flex flex-col gap-4">{@render action()}</section>
			<section class="flex flex-col gap-3">{@render steps()}</section>
		</div>
	</div>
{:else}
	<div class="layout">
		<div class="head flex flex-col gap-3">
			<h1 class="leading-[0.95] font-bold tracking-[-0.04em]">
				{title[0]}<br /><span class="text-coral">{title[1]}</span>
			</h1>
			<p class="muted text-lg leading-snug">{lede}</p>
		</div>
		<div class="phone">
			<Phone {frames} />
		</div>
		<section class="steps flex flex-col gap-3">{@render steps()}</section>
		<section class="action flex flex-col gap-4">{@render action()}</section>
	</div>
{/if}

<style>
	.split {
		display: grid;
		gap: 2.5rem 3rem;
	}
	@media (min-width: 56rem) {
		.split {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			align-items: start;
		}
	}
	.layout {
		display: grid;
		gap: 1.75rem 1rem;
		/* Columns may not grow with a long name, or the page gets wider than a phone. */
		grid-template-columns: minmax(0, 1fr) 5.5rem;
		grid-template-areas:
			'head phone'
			'steps steps'
			'action action';
		align-items: start;
	}
	.head {
		grid-area: head;
	}
	/* As big as "Your year on" fits beside the phone, at every width. */
	h1 {
		font-size: clamp(1.9rem, 9.7vw, 2.9rem);
	}
	.phone {
		grid-area: phone;
		transform: rotate(6deg);
		margin-top: 0.5rem;
	}
	.steps {
		grid-area: steps;
	}
	.action {
		grid-area: action;
	}
	@media (min-width: 27rem) {
		.layout {
			grid-template-columns: minmax(0, 1fr) 7.5rem;
		}
	}
	@media (min-width: 56rem) {
		h1 {
			font-size: min(4.9vw, 4rem);
		}
		.layout {
			grid-template-columns: minmax(0, 1fr) 15rem minmax(0, 1fr);
			grid-template-areas:
				'head phone action'
				'steps phone action';
			gap: 1.75rem 3rem;
		}
		.phone {
			transform: rotate(3deg);
			margin-top: 1rem;
		}
	}
</style>
