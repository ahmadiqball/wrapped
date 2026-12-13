<!-- Letterboxd-style rating: whole stars plus a half, drawn as SVG (Inter Tight has no ★). -->
<script lang="ts">
	interface Props {
		rating: number;
		size?: number;
		color?: string;
	}

	let { rating, size = 64, color = 'var(--lb-green)' }: Props = $props();
	const id = $props.id();
	const whole = $derived(Math.floor(rating));
	const half = $derived(rating % 1 >= 0.5);
	const star = 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z';
</script>

<span class="stars" style:color style:gap="{size * 0.12}px" aria-label="{rating} stars">
	{#each Array.from({ length: whole }, (_, i) => i) as i (i)}
		<svg viewBox="0 0 24 24" width={size} height={size}><path d={star} fill="currentColor" /></svg>
	{/each}
	{#if half}
		<svg viewBox="0 0 24 24" width={size} height={size}>
			<clipPath id="half-{id}"><rect width="12" height="24" /></clipPath>
			<path d={star} fill="currentColor" clip-path="url(#half-{id})" />
		</svg>
	{/if}
</span>

<style>
	.stars {
		display: inline-flex;
		flex: none;
	}
</style>
