<!-- A star drawn as SVG: Lato and Merriweather have no ★ glyph, so a text star falls back to whatever the system has. -->
<script lang="ts">
	let { size = '0.85em' }: { size?: string } = $props();
</script>

<svg class="star" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
	<path
		d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z"
		fill="currentColor"
	/>
</svg>

<style>
	.star {
		display: inline-block;
		vertical-align: baseline;
		margin-left: 0.06em;
	}
</style>
