<script lang="ts">
	import { page } from '$app/state';

	let title = $derived(
		page.url.searchParams.get('type') === 'TRANSFER' ? 'New transfer' : 'New transaction'
	);
</script>

<svelte:head>
	<title>{title} · Financare</title>
</svelte:head>

<div class="flex flex-col gap-2">
	<h1 class="text-xl font-bold">{title}</h1>
	<p class="text-muted-foreground">Not available on the web yet</p>
</div>
