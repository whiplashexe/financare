<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		if (auth.status === 'signedIn') goto(resolve('/(app)'));
	});
</script>

{#if auth.status === 'signedOut'}
	<main class="flex min-h-svh items-center justify-center bg-background p-6">
		<div class="w-full max-w-sm">
			{@render children()}
		</div>
	</main>
{/if}
