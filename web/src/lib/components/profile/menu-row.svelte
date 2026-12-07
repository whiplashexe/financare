<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import type { Component } from 'svelte';

	let {
		icon: Icon,
		label,
		value,
		href,
		onclick,
		destructive = false
	}: {
		icon: Component;
		label: string;
		value?: string;
		href?: string;
		onclick?: () => void;
		destructive?: boolean;
	} = $props();

	let base = $derived([
		'flex w-full items-center gap-3 px-4 py-4 text-left',
		destructive && 'text-destructive'
	]);
</script>

{#snippet content()}
	<span class={destructive ? '' : 'text-muted-foreground'}><Icon /></span>
	<span class="flex-1 font-medium">{label}</span>
	{#if value}
		<span class="max-w-1/2 truncate text-sm text-muted-foreground">{value}</span>
	{/if}
	{#if href || onclick}
		<ChevronRight class="size-4 text-muted-foreground" />
	{/if}
{/snippet}

{#if href}
	<a {href} class={[base, 'hover:bg-muted']}>{@render content()}</a>
{:else if onclick}
	<button type="button" {onclick} class={[base, 'hover:bg-muted']}>{@render content()}</button>
{:else}
	<div class={base}>{@render content()}</div>
{/if}
