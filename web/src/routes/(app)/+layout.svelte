<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		if (auth.status === 'signedOut') goto(resolve('/(auth)/login'));
	});
</script>

{#if auth.status === 'signedIn'}
	{@render children()}
{/if}
