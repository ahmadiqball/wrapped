<!-- Inner pages: one clear way back to the home page, above the page heading. -->
<script lang="ts">
	import { asset, resolve } from '$app/paths';
</script>

<nav class="flex items-center justify-between">
	<a href={resolve('/')} class="btn-ghost min-h-10 gap-2 pr-4 pl-3 text-sm">
		<span aria-hidden="true" class="text-base">←</span> Home
	</a>
	<img src={asset('favicon.svg')} alt="" class="size-8" />
</nav>
