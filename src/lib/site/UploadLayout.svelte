<script lang="ts">
	import type { Snippet } from 'svelte';
	import Phone from './Phone.svelte';

	interface Props {
		/** The heading, with the last word picked out, e.g. ['Your year in', 'books.']. */
		title: [string, string];
		lede: string;
		frames: { src: string; alt: string }[];
		steps: Snippet;
		action: Snippet;
	}

	let { title, lede, frames, steps, action }: Props = $props();
</script>

<div class="layout">
	<div class="head flex flex-col gap-3">
		<h1 class="text-[clamp(2.5rem,9vw,4rem)] leading-[0.95] font-bold tracking-[-0.04em]">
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

<style>
	.layout {
		display: grid;
		gap: 1.75rem 1.25rem;
		grid-template-columns: 1fr 7.5rem;
		grid-template-areas:
			'head phone'
			'steps steps'
			'action action';
		align-items: start;
	}
	.head {
		grid-area: head;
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
	@media (min-width: 56rem) {
		.layout {
			grid-template-columns: 1fr 15rem 1fr;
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
