<!--
	The sample year's best cards in a row you swipe sideways, so a visitor sees what they get
	before being asked for their file. Tapping one plays the sample from that card.
-->
<script lang="ts">
	interface Props {
		frames: { id: string; src: string; alt: string }[];
		/** Gets the tapped card's id. */
		onopen: (id: string) => void;
	}

	let { frames, onopen }: Props = $props();
</script>

<ul class="row" aria-label="Sample cards">
	{#each frames as frame (frame.id)}
		<li>
			<button
				type="button"
				onclick={() => onopen(frame.id)}
				aria-label="Play the sample from: {frame.alt}"
			>
				<img
					src={frame.src}
					alt={frame.alt}
					width="432"
					height="768"
					loading="lazy"
					decoding="async"
				/>
			</button>
		</li>
	{/each}
</ul>

<style>
	/* Runs to the screen edges on a phone, so the next card peeks in and invites a swipe. */
	.row {
		display: flex;
		gap: 0.7rem;
		margin: -0.75rem -1.25rem -1rem;
		padding: 1rem 1.25rem 2rem;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scroll-padding: 0 1.25rem;
		scrollbar-width: none;
	}
	.row::-webkit-scrollbar {
		display: none;
	}
	li {
		flex: none;
		width: 7.25rem;
		scroll-snap-align: start;
	}
	li:nth-child(odd) button {
		transform: rotate(-1.5deg);
	}
	li:nth-child(even) button {
		transform: rotate(1.5deg);
	}
	button {
		display: block;
		width: 100%;
		overflow: hidden;
		border-radius: 0.6rem;
		box-shadow: 0 8px 16px rgb(80 30 0 / 0.22);
		transition: transform 0.2s;
	}
	button:hover {
		transform: translateY(-4px) rotate(0deg);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 9 / 16;
		background: #14181c;
	}
	@media (min-width: 40rem) {
		.row {
			margin-inline: -2rem;
			padding-inline: 2rem;
			scroll-padding: 0 2rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}
	}
</style>
