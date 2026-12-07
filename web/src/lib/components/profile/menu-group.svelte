<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="flex flex-col gap-2">
	<h2 class="px-1 text-sm font-semibold text-muted-foreground">{title}</h2>
	<div class="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
		{@render children()}
	</div>
</section>
