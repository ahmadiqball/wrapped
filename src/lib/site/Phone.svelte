<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		/** Card images, shown in turn like a Story. */
		frames: { src: string; alt: string }[];
		/** Milliseconds per card. */
		every?: number;
		class?: string;
	}

	let { frames, every = 3200, class: className = '' }: Props = $props();

	let at = $state(0);
	let moving = $state(false);
	let timer: ReturnType<typeof setInterval> | undefined;

	function restart() {
		clearInterval(timer);
		if (moving) timer = setInterval(() => (at = (at + 1) % frames.length), every);
	}

	function next() {
		at = (at + 1) % frames.length;
		restart();
	}

	onMount(() => {
		moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		restart();
		return () => clearInterval(timer);
	});
</script>

<button
	type="button"
	class="phone {className}"
	style:--every="{every}ms"
	onclick={next}
	aria-label="Sample cards, {at + 1} of {frames.length}. Show the next one."
>
	<span class="screen">
		<span class="bars" aria-hidden="true">
			{#each frames as frame, i (frame.src)}
				<i class:done={i < at}>
					{#if i === at}<b class:run={moving}></b>{/if}
				</i>
			{/each}
		</span>
		{#each frames as frame, i (frame.src)}
			<img
				src={frame.src}
				alt={i === at ? frame.alt : ''}
				class:on={i === at}
				loading={i === 0 ? 'eager' : 'lazy'}
				width="480"
				height="853"
			/>
		{/each}
	</span>
</button>

<style>
	.phone {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 9 / 19;
		border-radius: 14% / 6.6%;
		background: #000;
		padding: 4%;
		box-shadow:
			0 0 0 2px var(--color-ink),
			0 30px 60px rgb(80 30 0 / 0.3);
		cursor: pointer;
	}
	.screen {
		position: relative;
		display: block;
		height: 100%;
		border-radius: 11% / 5.2%;
		overflow: hidden;
		background: #14181c;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		transition: opacity 0.5s;
	}
	img.on {
		opacity: 1;
	}
	.bars {
		position: absolute;
		z-index: 1;
		top: 4%;
		left: 5%;
		right: 5%;
		display: flex;
		gap: 4px;
	}
	.bars i {
		flex: 1;
		height: 3px;
		border-radius: 2px;
		background: rgb(255 255 255 / 0.35);
		overflow: hidden;
	}
	.bars i.done {
		background: #fff;
	}
	.bars b {
		display: block;
		height: 100%;
		background: #fff;
		transform-origin: left;
	}
	.bars b.run {
		animation: fill var(--every) linear both;
	}
	/* Grows by scaling, not width, so it doesn't make the page lay itself out on every frame. */
	@keyframes fill {
		from {
			transform: scaleX(0);
		}
		to {
			transform: scaleX(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		img {
			transition: none;
		}
	}
</style>
