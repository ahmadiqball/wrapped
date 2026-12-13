<!-- Five stars filled to `value` (fractions allowed), drawn as SVG so they export identically. -->
<script lang="ts">
	interface Props {
		value: number;
		size: number;
		color?: string;
	}

	let { value, size, color = 'currentColor' }: Props = $props();

	const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
	const id = $props.id();
	const pct = $derived(Math.max(0, Math.min(5, value)) / 5);
</script>

<svg
	width={size * 5}
	height={size}
	viewBox="0 0 120 24"
	aria-label="{value} out of 5 stars"
	role="img"
	style:color
>
	<defs>
		<clipPath {id}><rect x="0" y="0" width={120 * pct} height="24" /></clipPath>
	</defs>
	{#each [0, 1, 2, 3, 4] as i (i)}
		<path
			d={STAR}
			transform="translate({i * 24} 0)"
			fill="none"
			stroke="currentColor"
			stroke-width="1.4"
			opacity="0.45"
		/>
	{/each}
	<g clip-path="url(#{id})">
		{#each [0, 1, 2, 3, 4] as i (i)}
			<path d={STAR} transform="translate({i * 24} 0)" fill="currentColor" />
		{/each}
	</g>
</svg>
