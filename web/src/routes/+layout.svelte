<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { auth } from '#lib/auth.svelte.js';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		auth.restore();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Financare</title>
</svelte:head>

{@render children()}
