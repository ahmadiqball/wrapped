<!--
	Shown between choosing a file and the Stories opening: cards shuffle while covers or
	posters are fetched, then the page opens the Stories on its own.
-->
<script lang="ts">
	interface Props {
		/** What is being fetched, e.g. "posters". */
		what: string;
		doing?: string;
		progress: { done: number; total: number } | null;
		onskip: () => void;
	}

	let { what, doing = 'Finding', progress, onskip }: Props = $props();

	const share = $derived(progress && progress.total ? progress.done / progress.total : 0);
</script>

<div class="overlay" role="status" aria-live="polite">
	<div class="deck" aria-hidden="true">
		<i></i><i></i><i></i>
	</div>
	<p class="text-3xl font-bold tracking-tight">Making your wrap…</p>
	<div class="bar" aria-hidden="true"><b style:width="{Math.max(6, share * 100)}%"></b></div>
	<p class="muted min-h-6">
		{#if progress && progress.total}
			{doing} {what}: {progress.done} of {progress.total}
		{:else}
			Reading your file
		{/if}
	</p>
	<button type="button" class="link mt-2 text-sm" onclick={onskip}>Skip, play now</button>
</div>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.9rem;
		padding: 2rem;
		text-align: center;
		background: var(--color-paper);
		animation: fade-in 250ms ease-out both;
	}
	.overlay::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background:
			radial-gradient(45% 35% at 10% 0%, rgb(255 90 60 / 0.3), transparent 70%),
			radial-gradient(40% 35% at 95% 35%, rgb(122 92 255 / 0.22), transparent 70%),
			radial-gradient(55% 35% at 50% 100%, rgb(255 197 49 / 0.32), transparent 70%);
	}
	.deck {
		position: relative;
		width: 6.5rem;
		height: 11rem;
		margin-bottom: 1.25rem;
	}
	.deck i {
		position: absolute;
		inset: 0;
		border-radius: 0.9rem;
		border: 3px solid var(--color-ink);
		box-shadow: 0 14px 30px rgb(80 30 0 / 0.25);
		animation: shuffle 1.8s cubic-bezier(0.5, 0, 0.3, 1) infinite;
	}
	.deck i:nth-child(1) {
		background: var(--color-coral);
		animation-delay: -1.2s;
	}
	.deck i:nth-child(2) {
		background: var(--color-sun);
		animation-delay: -0.6s;
	}
	.deck i:nth-child(3) {
		background: var(--color-violet);
	}
	/* Each card slides out to the side, tilts, and tucks back in behind the others. */
	@keyframes shuffle {
		0% {
			transform: rotate(-12deg) translateX(-38%);
			z-index: 1;
		}
		33% {
			transform: rotate(0deg) translateX(0);
			z-index: 3;
		}
		66% {
			transform: rotate(12deg) translateX(38%);
			z-index: 2;
		}
		100% {
			transform: rotate(-12deg) translateX(-38%);
			z-index: 1;
		}
	}
	.bar {
		width: min(18rem, 80vw);
		height: 0.6rem;
		border-radius: 999px;
		background: rgb(34 26 16 / 0.1);
		overflow: hidden;
	}
	.bar b {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--color-coral), var(--color-sun));
		transition: width 0.4s ease-out;
	}
	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.deck i {
			animation: none;
		}
		.deck i:nth-child(1) {
			transform: rotate(-10deg) translateX(-30%);
		}
		.deck i:nth-child(3) {
			transform: rotate(10deg) translateX(30%);
		}
	}
</style>
