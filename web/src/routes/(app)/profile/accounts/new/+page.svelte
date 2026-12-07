<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ACCOUNT_TYPES } from '#lib/account-types.js';
	import { createAccount, type AccountType } from '#lib/api/accounts.js';
	import AmountInput from '#lib/components/amount-input.svelte';
	import ToggleSwitch from '#lib/components/toggle-switch.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import z from 'zod';

	const schema = z.object({
		name: z.string().trim().min(1, 'Name is required').max(50, 'Name is at most 50 characters'),
		institution: z.string().trim().max(50, 'Institution is at most 50 characters'),
		last4: z.string().regex(/^(\d{4})?$/, 'Must be exactly 4 digits')
	});

	const types = Object.entries(ACCOUNT_TYPES) as [
		AccountType,
		(typeof ACCOUNT_TYPES)[AccountType]
	][];

	let values = $state({ name: '', institution: '', last4: '' });
	let type = $state<AccountType>('BANK');
	let balance = $state('');
	let includeInTotal = $state(true);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = schema.safeParse(values);
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		const { name, institution, last4 } = parsed.data;

		submitting = true;
		try {
			await createAccount({
				name,
				type,
				initial_balance: Number(balance || 0),
				include_in_total: includeInTotal,
				...(type !== 'CASH' && institution ? { institution } : {}),
				...(last4 ? { last4 } : {})
			});
			await goto(resolve('/(app)/profile/accounts'));
		} catch (error) {
			const result = fromApi(error, ['name', 'institution', 'initial_balance', 'last4']);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};
</script>

<svelte:head>
	<title>New account · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile/accounts')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">New account</h1>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			<AmountInput
				id="initial-balance"
				label="Initial balance"
				bind:value={balance}
				error={errors.initial_balance}
			/>
			<Field.Field>
				<Field.Title>Account type</Field.Title>
				<div role="group" aria-label="Account type" class="grid grid-cols-3 gap-2">
					{#each types as [value, option] (value)}
						<button
							type="button"
							aria-pressed={type === value}
							onclick={() => (type = value)}
							class={[
								'flex flex-col items-center gap-2 rounded-3xl border p-4 font-medium',
								type === value
									? 'border-primary bg-primary text-primary-foreground'
									: 'border-border hover:bg-muted'
							]}
						>
							<option.icon class="size-5" />
							{option.label}
						</button>
					{/each}
				</div>
			</Field.Field>
			<Field.Field data-invalid={!!errors.name}>
				<Field.Label for="name">Account name</Field.Label>
				<Input id="name" bind:value={values.name} aria-invalid={!!errors.name} />
				{#if errors.name}
					<Field.Error>{errors.name}</Field.Error>
				{/if}
			</Field.Field>
			{#if type !== 'CASH'}
				<Field.Field data-invalid={!!errors.institution}>
					<Field.Label for="institution">Institution (optional)</Field.Label>
					<Input
						id="institution"
						bind:value={values.institution}
						aria-invalid={!!errors.institution}
					/>
					{#if errors.institution}
						<Field.Error>{errors.institution}</Field.Error>
					{/if}
				</Field.Field>
			{/if}
			<Field.Field data-invalid={!!errors.last4}>
				<Field.Label for="last4">Last 4 digits (optional)</Field.Label>
				<Input
					id="last4"
					inputmode="numeric"
					maxlength={4}
					bind:value={values.last4}
					aria-invalid={!!errors.last4}
				/>
				{#if errors.last4}
					<Field.Error>{errors.last4}</Field.Error>
				{/if}
			</Field.Field>
			<div class="flex items-center justify-between gap-3">
				<span id="include-in-total" class="font-medium">Count in total balance</span>
				<ToggleSwitch
					checked={includeInTotal}
					labelledby="include-in-total"
					onchange={(checked) => (includeInTotal = checked)}
				/>
			</div>
			{#if formError}
				<Field.Error>{formError}</Field.Error>
			{/if}
			<Button type="submit" disabled={submitting}>
				{submitting ? 'Saving...' : 'Add account'}
			</Button>
		</Field.Group>
	</form>
</div>
