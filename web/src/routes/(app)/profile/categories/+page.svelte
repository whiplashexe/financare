<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount } from 'svelte';

	const tabs = [
		{ value: 'OUTCOME', label: 'Outcome' },
		{ value: 'INCOME', label: 'Income' }
	] as const;

	let categories = $state<Category[] | null>(null);
	let failed = $state(false);
	let type = $state<Category['type']>(
		page.url.searchParams.get('type') === 'INCOME' ? 'INCOME' : 'OUTCOME'
	);

	let items = $derived((categories ?? []).filter((category) => category.type === type));

	const load = async () => {
		failed = false;
		try {
			categories = await listCategories();
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

<svelte:head>
	<title>Categories · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="flex-1 text-xl font-bold">Categories</h1>
		<Button size="sm" href="{resolve('/(app)/profile/categories/new')}?type={type}">
			<Plus />
			Add
		</Button>
	</div>

	<div class="grid grid-cols-2 gap-2">
		{#each tabs as tab (tab.value)}
			<Button
				variant={type === tab.value ? 'default' : 'outline'}
				aria-pressed={type === tab.value}
				onclick={() => (type = tab.value)}
			>
				{tab.label}
			</Button>
		{/each}
	</div>

	{#if failed}
		<div class="flex flex-col items-center gap-3">
			<p class="text-muted-foreground">Failed to load categories</p>
			<Button variant="outline" onclick={load}>Try again</Button>
		</div>
	{:else if !categories}
		<p class="text-muted-foreground">Loading...</p>
	{:else}
		<ul class="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
			{#each items as category (category.id)}
				<li>
					<a
						href={resolve('/(app)/profile/categories/[id]', { id: category.id })}
						class="flex items-center gap-3 px-4 py-3 hover:bg-muted"
					>
						<span class="flex size-10 items-center justify-center rounded-full bg-muted">
							<HugeiconsIcon
								icon={CATEGORY_ICON[category.icon ?? ''] ?? TYPE_FALLBACK_ICON[category.type]}
								size={18}
							/>
						</span>
						<span class="min-w-0 flex-1">
							<span class="block truncate font-medium">{category.name}</span>
							{#if category.is_fallback}
								<span class="block text-xs text-muted-foreground">Receives deleted categories</span>
							{/if}
						</span>
						<ChevronRight class="size-4 text-muted-foreground" />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>
