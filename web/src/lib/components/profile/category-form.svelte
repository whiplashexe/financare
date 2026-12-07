<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		createCategory,
		deleteCategory,
		updateCategory,
		type Category
	} from '#lib/api/categories.js';
	import { ApiError } from '#lib/api/error.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { CATEGORY_ICON } from '#lib/category-icons.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { untrack } from 'svelte';
	import z from 'zod';

	let {
		existing,
		initialType = 'OUTCOME'
	}: { existing?: Category; initialType?: Category['type'] } = $props();

	const schema = z.object({
		name: z.string().trim().min(1, 'Name is required').max(50, 'Name is at most 50 characters')
	});

	const types = [
		{ value: 'OUTCOME', label: 'Outcome' },
		{ value: 'INCOME', label: 'Income' }
	] as const;

	let name = $state(untrack(() => existing?.name ?? ''));
	let type = $state(untrack(() => existing?.type ?? initialType));
	let icon = $state(untrack(() => existing?.icon ?? null));
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);
	let removing = $state(false);
	let confirming = $state(false);
	let affected = $state<number | null>(null);

	let fallback = $derived(existing?.is_fallback ?? false);
	let back = $derived(`${resolve('/(app)/profile/categories')}?type=${type}`);

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = schema.safeParse({ name });
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		submitting = true;
		try {
			if (existing) {
				const input: { name?: string; icon?: string | null } = {};
				if (!fallback && parsed.data.name !== existing.name) input.name = parsed.data.name;
				if (icon !== existing.icon) input.icon = icon;
				if (Object.keys(input).length) await updateCategory(existing.id, input);
			} else {
				await createCategory({ name: parsed.data.name, type, ...(icon ? { icon } : {}) });
			}
			await goto(back);
		} catch (error) {
			const result = fromApi(error, ['name']);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};

	const remove = async () => {
		if (!existing) return;
		removing = true;
		formError = null;
		try {
			await deleteCategory(existing.id, affected !== null);
			await goto(back);
		} catch (error) {
			if (error instanceof ApiError && error.code === 'CONFIRMATION_REQUIRED') {
				const data = error.data as { affected_transactions?: number } | undefined;
				affected = data?.affected_transactions ?? 0;
				return;
			}
			formError = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			removing = false;
		}
	};

	const cancel = () => {
		confirming = false;
		affected = null;
	};
</script>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={back} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">{existing ? 'Edit category' : 'New category'}</h1>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			{#if !existing}
				<Field.Field>
					<Field.Title>Type</Field.Title>
					<div role="group" aria-label="Type" class="grid grid-cols-2 gap-2">
						{#each types as option (option.value)}
							<Button
								type="button"
								variant={type === option.value ? 'default' : 'outline'}
								aria-pressed={type === option.value}
								onclick={() => (type = option.value)}
							>
								{option.label}
							</Button>
						{/each}
					</div>
				</Field.Field>
			{/if}
			<Field.Field data-invalid={!!errors.name}>
				<Field.Label for="name">Name</Field.Label>
				<Input id="name" bind:value={name} disabled={fallback} aria-invalid={!!errors.name} />
				{#if fallback}
					<Field.Description>
						This category receives transactions of deleted ones, so it cannot be renamed
					</Field.Description>
				{/if}
				{#if errors.name}
					<Field.Error>{errors.name}</Field.Error>
				{/if}
			</Field.Field>
			<Field.Field>
				<Field.Title>Icon</Field.Title>
				<div role="group" aria-label="Icon" class="flex flex-wrap gap-3">
					{#each Object.entries(CATEGORY_ICON) as [key, data] (key)}
						<button
							type="button"
							aria-label={key}
							aria-pressed={icon === key}
							onclick={() => (icon = icon === key ? null : key)}
							class={[
								'flex size-12 items-center justify-center rounded-full border',
								icon === key
									? 'border-primary bg-primary text-primary-foreground'
									: 'border-border hover:bg-muted'
							]}
						>
							<HugeiconsIcon icon={data} size={20} />
						</button>
					{/each}
				</div>
			</Field.Field>
			{#if formError}
				<Field.Error>{formError}</Field.Error>
			{/if}
			<Button type="submit" disabled={submitting || removing}>
				{submitting ? 'Saving...' : 'Save'}
			</Button>
		</Field.Group>
	</form>

	{#if existing && !fallback}
		{#if confirming}
			<div class="flex flex-col gap-3 rounded-3xl border border-border p-4">
				<p class="text-sm">
					{#if affected === null}
						Delete "{existing.name}"?
					{:else}
						{affected}
						{affected === 1 ? 'transaction' : 'transactions'} in "{existing.name}" will move to
						Other, along with its templates and recurring plans.
					{/if}
				</p>
				<div class="flex gap-2">
					<Button variant="outline" disabled={removing} onclick={cancel}>Cancel</Button>
					<Button variant="destructive" disabled={removing} onclick={remove}>
						{removing ? 'Deleting...' : 'Delete'}
					</Button>
				</div>
			</div>
		{:else}
			<Button variant="outline" class="text-destructive" onclick={() => (confirming = true)}>
				Delete category
			</Button>
		{/if}
	{/if}
</div>
