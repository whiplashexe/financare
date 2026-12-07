<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import type { TransactionType } from '#lib/api/dashboard.js';
	import { createTransaction } from '#lib/api/transactions.js';
	import AmountInput from '#lib/components/amount-input.svelte';
	import ChipGroup from '#lib/components/chip-group.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { toDateTimeInput, toDigits } from '#lib/format.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import { toTransactionInput, transactionSchema } from '#lib/transaction-schema.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount } from 'svelte';

	const TYPES: { value: TransactionType; label: string; amount: string }[] = [
		{ value: 'OUTCOME', label: 'Outcome', amount: 'Amount spent' },
		{ value: 'INCOME', label: 'Income', amount: 'Amount received' },
		{ value: 'TRANSFER', label: 'Transfer', amount: 'Amount to transfer' }
	];

	const FIELDS = [
		'amount',
		'name',
		'date',
		'account_id',
		'to_account_id',
		'admin_fee',
		'category_id',
		'location',
		'note'
	];

	const idempotencyKey = crypto.randomUUID();
	const initialType = TYPES.find((item) => item.value === page.url.searchParams.get('type'));

	let values = $state({
		type: initialType?.value ?? ('OUTCOME' as TransactionType),
		amount: '',
		name: '',
		date: toDateTimeInput(),
		account_id: '',
		to_account_id: '',
		admin_fee: '',
		category_id: '',
		location: '',
		note: ''
	});
	let accounts = $state<Account[] | null>(null);
	let categories = $state<Category[]>([]);
	let loadFailed = $state(false);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	let isTransfer = $derived(values.type === 'TRANSFER');
	let amountLabel = $derived(TYPES.find((item) => item.value === values.type)!.amount);
	let accountOptions = $derived(
		(accounts ?? []).map((account) => ({ value: account.id, label: account.name }))
	);
	let destinationOptions = $derived(
		accountOptions.filter((option) => option.value !== values.account_id)
	);
	let categoryOptions = $derived(
		categories
			.filter((category) => category.type === values.type)
			.map((category) => ({ value: category.id, label: category.name }))
	);

	const load = async () => {
		loadFailed = false;
		try {
			const [list, found] = await Promise.all([listAccounts(), listCategories()]);
			categories = found;
			accounts = list.accounts;
			values.account_id ||= list.accounts[0]?.id ?? '';
		} catch {
			loadFailed = true;
		}
	};

	const selectType = (type: TransactionType) => {
		values.type = type;
		values.category_id = '';
		errors = {};
		formError = null;
	};

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = transactionSchema.safeParse(values);
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		const source = accounts?.find((account) => account.id === parsed.data.account_id);
		const total = Number(parsed.data.amount) + Number(parsed.data.admin_fee || 0);
		if (parsed.data.type === 'TRANSFER' && source && total > source.current_balance) {
			errors = { amount: `Insufficient balance in ${source.name}` };
			return;
		}

		submitting = true;
		try {
			const result = await createTransaction({
				input: toTransactionInput(parsed.data),
				idempotencyKey
			});
			if (result.warnings.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
				alert('Saved. This transaction left the account balance below zero.');
			}
			await goto(resolve('/(app)'));
		} catch (error) {
			const failure = fromApi(error, FIELDS);
			errors = failure.fields;
			formError = failure.form;
		} finally {
			submitting = false;
		}
	};

	onMount(load);
</script>

<svelte:head>
	<title>New transaction · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-lg flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">New transaction</h1>
	</div>

	{#if loadFailed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load the form</p>
			<Button variant="outline" size="sm" onclick={load}>Try again</Button>
		</div>
	{:else if !accounts}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else if accounts.length === 0}
		<p class="rounded-3xl border border-dashed p-6 text-center text-muted-foreground">
			Add an account before recording a transaction
		</p>
	{:else}
		<form onsubmit={submit} novalidate>
			<Field.Group>
				<div class="grid grid-cols-3 gap-2">
					{#each TYPES as item (item.value)}
						<Button
							type="button"
							variant={values.type === item.value ? 'default' : 'outline'}
							aria-pressed={values.type === item.value}
							onclick={() => selectType(item.value)}
						>
							{item.label}
						</Button>
					{/each}
				</div>

				<AmountInput
					id="amount"
					label={amountLabel}
					bind:value={values.amount}
					error={errors.amount}
				/>

				<Field.Field data-invalid={!!errors.name}>
					<Field.Label for="name">Name</Field.Label>
					<Input
						id="name"
						placeholder={isTransfer ? 'Top up wallet' : 'Lunch'}
						bind:value={values.name}
						aria-invalid={!!errors.name}
					/>
					{#if errors.name}
						<Field.Error>{errors.name}</Field.Error>
					{/if}
				</Field.Field>

				<Field.Field data-invalid={!!errors.date}>
					<Field.Label for="date">Date</Field.Label>
					<Input
						id="date"
						type="datetime-local"
						max={toDateTimeInput()}
						bind:value={values.date}
						aria-invalid={!!errors.date}
					/>
					{#if errors.date}
						<Field.Error>{errors.date}</Field.Error>
					{/if}
				</Field.Field>

				<ChipGroup
					label={isTransfer ? 'From account' : 'Account'}
					options={accountOptions}
					bind:value={values.account_id}
					error={errors.account_id}
				/>

				{#if isTransfer}
					<ChipGroup
						label="To account"
						options={destinationOptions}
						bind:value={values.to_account_id}
						error={errors.to_account_id}
					/>
					<Field.Field data-invalid={!!errors.admin_fee}>
						<Field.Label for="admin_fee">Admin fee (optional)</Field.Label>
						<Input
							id="admin_fee"
							inputmode="numeric"
							placeholder="0"
							bind:value={() => values.admin_fee, (text) => (values.admin_fee = toDigits(text))}
							aria-invalid={!!errors.admin_fee}
						/>
						{#if errors.admin_fee}
							<Field.Error>{errors.admin_fee}</Field.Error>
						{/if}
					</Field.Field>
				{:else}
					<ChipGroup
						label="Category (optional)"
						options={categoryOptions}
						bind:value={values.category_id}
						error={errors.category_id}
						allowClear
					/>
				{/if}

				<Field.Field data-invalid={!!errors.location}>
					<Field.Label for="location">Location (optional)</Field.Label>
					<Input id="location" bind:value={values.location} aria-invalid={!!errors.location} />
					{#if errors.location}
						<Field.Error>{errors.location}</Field.Error>
					{/if}
				</Field.Field>

				<Field.Field data-invalid={!!errors.note}>
					<Field.Label for="note">Note (optional)</Field.Label>
					<Textarea id="note" bind:value={values.note} aria-invalid={!!errors.note} />
					{#if errors.note}
						<Field.Error>{errors.note}</Field.Error>
					{/if}
				</Field.Field>

				{#if formError}
					<Field.Error>{formError}</Field.Error>
				{/if}

				<Button type="submit" disabled={submitting}>
					{submitting ? 'Saving...' : 'Save'}
				</Button>
			</Field.Group>
		</form>
	{/if}
</div>
