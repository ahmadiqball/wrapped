<script lang="ts">
	import type { Snippet } from 'svelte';

	let { steps }: { steps: Snippet[] } = $props();
</script>

<ol class="flex flex-col gap-2.5">
	{#each steps as step, i (i)}
		<li
			class="flex gap-3.5 rounded-2xl bg-white p-3.5 leading-snug shadow-[0_0_0_2px_rgb(34_26_16/0.08)]"
		>
			<span
				class="grid size-8 flex-none place-items-center rounded-full bg-sun font-bold"
				aria-hidden="true"
			>
				{i + 1}
			</span>
			<span class="min-w-0 pt-1">{@render step()}</span>
		</li>
	{/each}
</ol>
