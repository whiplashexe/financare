<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.js';
	import TabBar from '#lib/components/tab-bar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		if (auth.status === 'signedOut') goto(resolve('/(auth)/login'));
	});
</script>

{#if auth.status === 'signedIn'}
	<div class="min-h-svh bg-background">
		<main class="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 sm:px-6">
			{@render children()}
		</main>
		<TabBar />
	</div>
{/if}
