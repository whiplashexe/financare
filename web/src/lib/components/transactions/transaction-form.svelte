<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import type { TransactionType } from '#lib/api/dashboard.js';
	import {
		createTemplate,
		listTemplates,
		recordTemplate,
		type Template
	} from '#lib/api/templates.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import { auth } from '#lib/auth.svelte.js';
	import { ApiError } from '#lib/api/error.js';
	import SaveTemplate from '#lib/components/save-template.svelte';
	import { createTransaction } from '#lib/api/transactions.js';
	import AmountInput from '#lib/components/amount-input.svelte';
	import TransactionItems from '#lib/components/transaction-items.svelte';
	import AccountPicker from '#lib/components/account-picker.svelte';
	import ChipGroup from '#lib/components/chip-group.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { formatMoney, toDateTimeInput, toDigits } from '#lib/format.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import {
		applyRates,
		checkItems,
		fromApiItems,
		itemDraft,
		itemsTotal,
		toItemInputs,
		type ItemValues
	} from '#lib/transaction-items.js';
	import { toTransactionInput, transactionSchema } from '#lib/transaction-schema.js';
	import { updateTransaction, type Transaction } from '#lib/api/transactions.js';
	import { toTransactionUpdate } from '#lib/transaction-schema.js';
	import ArrowDownLeft from '@lucide/svelte/icons/arrow-down-left';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount, untrack } from 'svelte';
	import z from 'zod';

	let { transaction }: { transaction?: Transaction } = $props();

	const existing = untrack(() => transaction);
	const backHref = existing
		? resolve('/(app)/transactions/[id]', { id: existing.id })
		: resolve('/(app)');
	const title = existing ? 'Edit transaction' : 'New transaction';

	const TYPES: {
		value: TransactionType;
		label: string;
		amount: string;
		icon: typeof ArrowLeftRight;
		hint: string;
	}[] = [
		{
			value: 'OUTCOME',
			label: 'Outcome',
			amount: 'Amount spent',
			icon: ArrowUpRight,
			hint: 'Money you spend'
		},
		{
			value: 'INCOME',
			label: 'Income',
			amount: 'Amount received',
			icon: ArrowDownLeft,
			hint: 'Money you receive'
		},
		{
			value: 'TRANSFER',
			label: 'Transfer',
			amount: 'Amount to transfer',
			icon: ArrowLeftRight,
			hint: 'Between your accounts'
		}
	];

	const FIELDS = [
		'amount',
		'name',
		'date',
		'account_id',
		'to_account_id',
		'admin_fee',
		'category_id',
		'items',
		'location',
		'note'
	];

	const idempotencyKey = crypto.randomUUID();
	const recordKey = crypto.randomUUID();
	const initialType = TYPES.find((item) => item.value === page.url.searchParams.get('type'));

	const initialDate = () => {
		const now = toDateTimeInput();
		const key = page.url.searchParams.get('date');
		if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return now;
		const value = `${key}T${now.slice(11)}`;
		return value > now ? now : value;
	};

	const blank = {
		type: initialType?.value ?? ('OUTCOME' as TransactionType),
		amount: '',
		name: '',
		date: initialDate(),
		account_id: '',
		to_account_id: '',
		admin_fee: '',
		category_id: '',
		items: [] as ItemValues[],
		location: '',
		note: '',
		tags: [] as string[],
		template_id: ''
	};
	let values = $state(
		existing
			? {
					type: existing.type,
					amount: String(existing.amount),
					name: existing.name,
					date: toDateTimeInput(new Date(existing.date)),
					account_id: existing.account_id,
					to_account_id: existing.to_account_id ?? '',
					admin_fee: existing.admin_fee ? String(existing.admin_fee) : '',
					category_id: existing.category_id ?? '',
					items: fromApiItems(existing.items),
					location: existing.location ?? '',
					note: existing.note ?? '',
					tags: [...existing.tags],
					template_id: ''
				}
			: blank
	);
	let templates = $state<Template[]>([]);
	let applied = $state('');
	let accounts = $state<Account[] | null>(null);
	let categories = $state<Category[]>([]);
	let loadFailed = $state(false);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	let isTransfer = $derived(values.type === 'TRANSFER');
	let amountLabel = $derived(TYPES.find((item) => item.value === values.type)!.amount);
	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let destinations = $derived(
		(accounts ?? []).filter((account) => account.id !== values.account_id)
	);
	let categoryOptions = $derived(
		categories
			.filter((category) => category.type === values.type)
			.map((category) => ({
				value: category.id,
				label: category.name,
				icon: CATEGORY_ICON[category.icon ?? ''] ?? TYPE_FALLBACK_ICON[category.type]
			}))
	);

	let lineTotals = $derived(applyRates({ items: values.items }));
	let total = $derived(itemsTotal({ items: lineTotals.map((price) => ({ total_price: price })) }));
	let hasItems = $derived(!isTransfer && total > 0);
	let lastTotal = untrack(() =>
		itemsTotal({
			items: applyRates({ items: values.items }).map((price) => ({ total_price: price }))
		})
	);

	$effect(() => {
		if (total === lastTotal) return;
		lastTotal = total;
		if (total > 0) values.amount = String(total);
	});

	let selected = $derived(templates.find((template) => template.id === values.template_id));
	let canRecord = $derived(
		!!selected &&
			selected.missing.length === 0 &&
			applied === JSON.stringify(values) &&
			values.date.slice(0, 10) === toDateTimeInput().slice(0, 10)
	);

	const loadTemplates = async () => {
		try {
			templates = await listTemplates();
		} catch {
			templates = [];
		}
	};

	const selectTemplate = (template: Template) => {
		const clear = template.id === values.template_id;
		const items = clear ? [] : fromApiItems(template.items);
		const totals = applyRates({ items });
		lastTotal = itemsTotal({ items: totals.map((price) => ({ total_price: price })) });
		errors = {};
		formError = null;
		Object.assign(values, {
			type: clear ? values.type : template.type,
			amount: clear || !template.amount ? '' : String(template.amount),
			name: clear ? '' : template.transaction_name,
			date: initialDate(),
			account_id: clear ? (accounts?.[0]?.id ?? '') : (template.account_id ?? ''),
			to_account_id: clear ? '' : (template.to_account_id ?? ''),
			admin_fee: '',
			category_id: clear ? '' : (template.category_id ?? ''),
			items,
			location: clear ? '' : (template.location ?? ''),
			note: clear ? '' : (template.note ?? ''),
			tags: clear ? [] : [...template.tags],
			template_id: clear ? '' : template.id
		});
		applied = JSON.stringify(values);
	};

	const finish = async (result: { warnings: { code: string }[] }) => {
		if (result.warnings.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
			alert('Saved. This transaction left the account balance below zero.');
		}
		await goto(backHref, { replaceState: !!existing });
	};

	const recordNow = async () => {
		if (!selected) return;
		formError = null;
		submitting = true;
		try {
			await finish(await recordTemplate({ id: selected.id, idempotencyKey: recordKey }));
		} catch (error) {
			formError = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			submitting = false;
		}
	};

	const saveTemplate = async (name: string) => {
		if (!values.name.trim()) throw new Error('Fill in the transaction name first');
		const transfer = values.type === 'TRANSFER';
		const items = values.items.map((item, index) => ({ ...item, total_price: lineTotals[index] }));
		const checked = z
			.array(itemDraft)
			.superRefine((list, ctx) => checkItems({ items: list, ctx }))
			.safeParse(transfer ? [] : items);
		if (!checked.success) throw new Error('Fix the item lines first');

		await createTemplate({
			name,
			type: values.type,
			transaction_name: values.name.trim(),
			amount: Number(values.amount) || null,
			account_id: values.account_id || null,
			to_account_id: transfer ? values.to_account_id || null : null,
			category_id: transfer ? null : values.category_id || null,
			location: values.location.trim() || null,
			note: values.note.trim() || null,
			tags: values.tags,
			items: toItemInputs({ items: checked.data })
		});
		await loadTemplates();
	};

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
		values.template_id = '';
		errors = {};
		formError = null;
	};

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = transactionSchema.safeParse({
			...values,
			items: values.items.map((item, index) => ({ ...item, total_price: lineTotals[index] }))
		});
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		const source = accounts?.find((account) => account.id === parsed.data.account_id);
		const total = Number(parsed.data.amount) + Number(parsed.data.admin_fee || 0);
		if (!existing && parsed.data.type === 'TRANSFER' && source && total > source.current_balance) {
			errors = { amount: `Insufficient balance in ${source.name}` };
			return;
		}

		submitting = true;
		try {
			const result = existing
				? await updateTransaction({ id: existing.id, input: toTransactionUpdate(parsed.data) })
				: await createTransaction({ input: toTransactionInput(parsed.data), idempotencyKey });
			await finish(result);
		} catch (error) {
			const failure = fromApi(error, FIELDS);
			errors = failure.fields;
			formError = failure.form;
		} finally {
			submitting = false;
		}
	};

	onMount(() => {
		load();
		if (!existing) loadTemplates();
	});
</script>

<svelte:head>
	<title>{title} · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={backHref} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">{title}</h1>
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
				{#if templates.length}
					<Field.Field>
						<Field.Title>Templates</Field.Title>
						<div class="flex gap-2 overflow-x-auto pb-1">
							{#each templates as template (template.id)}
								<Button
									type="button"
									size="sm"
									class="shrink-0"
									variant={template.id === values.template_id ? 'default' : 'outline'}
									aria-pressed={template.id === values.template_id}
									onclick={() => selectTemplate(template)}
								>
									{template.name}
								</Button>
							{/each}
						</div>
						{#if canRecord && selected}
							<div class="flex items-center justify-between gap-3 rounded-3xl border p-4">
								<p class="text-sm text-muted-foreground">
									Record {formatMoney({ amount: selected.amount ?? 0 })} now, or edit it below
								</p>
								<Button type="button" size="sm" disabled={submitting} onclick={recordNow}>
									Record now
								</Button>
							</div>
						{/if}
					</Field.Field>
				{/if}

				<div class="grid grid-cols-3 gap-3">
					{#each TYPES as item (item.value)}
						{@const Icon = item.icon}
						{@const selected = values.type === item.value}
						<button
							type="button"
							aria-pressed={selected}
							onclick={() => selectType(item.value)}
							class={[
								'flex min-w-0 flex-col items-center gap-2 rounded-3xl border p-4 font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
								selected ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'
							]}
						>
							<span
								class={[
									'flex size-12 items-center justify-center rounded-xl',
									selected ? 'bg-primary-foreground/15' : 'bg-muted'
								]}
							>
								<Icon class="size-6" />
							</span>
							<span class="max-w-full truncate">{item.label}</span>
							<span class="text-center text-xs font-normal opacity-60">{item.hint}</span>
						</button>
					{/each}
				</div>

				<AmountInput
					id="amount"
					label={amountLabel}
					bind:value={values.amount}
					error={errors.amount}
				/>

				{#if hasItems}
					<p class="text-center text-sm text-muted-foreground">
						{#if values.amount === String(total)}
							Updated from items
						{:else}
							Items total {formatMoney({ amount: total })} · difference
							{formatMoney({ amount: Math.abs(Number(values.amount || 0) - total) })}
						{/if}
					</p>
				{/if}

				<div class="grid items-start gap-8 sm:grid-cols-2 sm:gap-5">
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
				</div>

				<AccountPicker
					label={isTransfer ? 'From account' : 'Account'}
					{accounts}
					{hidden}
					bind:value={values.account_id}
					error={errors.account_id}
				/>

				{#if isTransfer}
					<AccountPicker
						label="To account"
						accounts={destinations}
						{hidden}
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
					<TransactionItems bind:items={values.items} totals={lineTotals} {errors} />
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
				{#if !existing}
					<SaveTemplate onsave={saveTemplate} />
				{/if}
			</Field.Group>
		</form>
	{/if}
</div>
