<script lang="ts">
	import { asset, resolve } from '$app/paths';
</script>

<a href={resolve('/')} class="inline-flex items-center gap-2.5 font-bold">
	<img src={asset('favicon.svg')} alt="" class="size-8" />
	wrapped for anything
</a>
