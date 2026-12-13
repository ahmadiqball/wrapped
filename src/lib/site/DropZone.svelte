<script lang="ts">
	interface Props {
		/** What to ask for, e.g. "Choose your Goodreads CSV". */
		label: string;
		accept: string;
		onfile: (file: File) => void;
		/** Called on the tap that opens the file picker (a real user gesture). */
		onpick?: () => void;
	}

	let { label, accept, onfile, onpick }: Props = $props();
	let dragging = $state(false);
</script>

<label
	class="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[28px] bg-white px-6 py-10 text-center outline-2 -outline-offset-8 transition-colors outline-dashed {dragging
		? 'bg-sun/40 outline-ink'
		: 'outline-ink/30 hover:outline-ink/60'}"
	ondragover={(e) => {
		e.preventDefault();
		dragging = true;
	}}
	ondragleave={() => (dragging = false)}
	ondrop={(e) => {
		e.preventDefault();
		onpick?.();
		dragging = false;
		const file = e.dataTransfer?.files[0];
		if (file) onfile(file);
	}}
>
	<span class="btn pointer-events-none">{label}</span>
	<span class="muted text-sm">or drop it here · it never leaves your browser</span>
	<input
		type="file"
		{accept}
		class="sr-only"
		onclick={() => onpick?.()}
		onchange={(e) => {
			const file = e.currentTarget.files?.[0];
			if (file) onfile(file);
		}}
	/>
</label>
