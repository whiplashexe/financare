<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import {
		completeOneTimePlan,
		confirmOccurrence,
		getOneTimePlan,
		getRecurringPlan
	} from '#lib/api/plans.js';
	import { auth } from '#lib/auth.svelte.js';
	import AccountPicker from '#lib/components/account-picker.svelte';
	import TransactionItems from '#lib/components/transaction-items.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { toDateTimeInput, toDigits, withDots } from '#lib/format.js';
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
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount } from 'svelte';
	import z from 'zod';

	const schema = z
		.object({
			amount: z.string().refine((value) => Number(value) > 0, 'Amount must be more than 0'),
			date: z
				.string()
				.min(1, 'Date is required')
				.refine((value) => new Date(value).getTime() <= Date.now() + 60_000, {
					message: 'Date cannot be in the future'
				}),
			account_id: z.string().min(1, 'Choose an account'),
			items: z.array(itemDraft).max(100, 'At most 100 items')
		})
		.superRefine((values, ctx) => checkItems({ items: values.items, ctx }));

	const kind = page.params.kind === 'one-time' ? 'one-time' : 'recurring';
	const id = page.params.id!;
	const backHref = resolve('/(app)/plans/[kind]/[id]', { kind, id });
	const idempotencyKey = crypto.randomUUID();

	let values = $state({
		amount: '',
		date: toDateTimeInput(),
		account_id: '',
		items: [] as ItemValues[]
	});
	let name = $state('');
	let dueDate = $state<string | null>(null);
	let accounts = $state<Account[]>([]);
	let ready = $state(false);
	let unavailable = $state<string | null>(null);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let lineTotals = $derived(applyRates({ items: values.items }));
	let total = $derived(itemsTotal({ items: lineTotals.map((price) => ({ total_price: price })) }));
	let lastTotal = 0;

	$effect(() => {
		if (total === lastTotal) return;
		lastTotal = total;
		if (total > 0) values.amount = String(total);
	});

	const fill = (amount: number, accountId: string | null, items: ItemValues[]) => {
		lastTotal = itemsTotal({
			items: applyRates({ items }).map((price) => ({ total_price: price }))
		});
		values.amount = String(amount);
		values.account_id = accountId ?? accounts[0]?.id ?? '';
		values.items = items;
	};

	const load = async () => {
		unavailable = null;
		try {
			accounts = (await listAccounts()).accounts;
			if (kind === 'recurring') {
				const plan = await getRecurringPlan(id);
				if (plan.status !== 'ACTIVE' || !plan.next_due_date) {
					unavailable = 'There is nothing to record for this plan';
					return;
				}
				name = plan.name;
				dueDate = plan.next_due_date;
				fill(plan.amount, plan.account_id, fromApiItems(plan.items));
			} else {
				const plan = await getOneTimePlan(id);
				if (plan.status !== 'PLANNED' && plan.status !== 'MISSED') {
					unavailable = 'There is nothing to record for this plan';
					return;
				}
				name = plan.name;
				fill(plan.target_amount, plan.source_account_id, fromApiItems(plan.items));
			}
			ready = true;
		} catch {
			unavailable = 'Failed to load the plan';
		}
	};

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;
		const parsed = schema.safeParse({
			...values,
			items: values.items.map((item, index) => ({ ...item, total_price: lineTotals[index] }))
		});
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		const input = {
			amount: Number(parsed.data.amount),
			date: new Date(parsed.data.date).toISOString(),
			account_id: parsed.data.account_id,
			items: toItemInputs({ items: parsed.data.items })
		};

		submitting = true;
		try {
			const result =
				kind === 'recurring'
					? await confirmOccurrence({ id, dueDate: dueDate!, idempotencyKey, input })
					: await completeOneTimePlan(id, input);
			if (result.warnings?.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
				alert('Saved. This transaction left the account balance below zero.');
			}
			await goto(backHref, { replaceState: true });
		} catch (error) {
			const failure = fromApi(error, ['amount', 'date', 'account_id', 'items']);
			errors = failure.fields;
			formError = failure.form;
		} finally {
			submitting = false;
		}
	};

	onMount(load);
</script>

<svelte:head>
	<title>Record plan · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={backHref} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="truncate text-xl font-bold">Record {name}</h1>
	</div>

	{#if unavailable}
		<p class="rounded-3xl border border-dashed p-6 text-center text-muted-foreground">
			{unavailable}
		</p>
	{:else if !ready}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else}
		<form onsubmit={submit} novalidate>
			<Field.Group>
				<div class="grid items-start gap-8 sm:grid-cols-2 sm:gap-5">
					<Field.Field data-invalid={!!errors.amount}>
						<Field.Label for="amount">Amount</Field.Label>
						<Input
							id="amount"
							inputmode="numeric"
							bind:value={() => withDots(values.amount), (text) => (values.amount = toDigits(text))}
							aria-invalid={!!errors.amount}
						/>
						{#if errors.amount}
							<Field.Error>{errors.amount}</Field.Error>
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
					label="Account"
					{accounts}
					{hidden}
					bind:value={values.account_id}
					error={errors.account_id}
				/>
				<TransactionItems bind:items={values.items} totals={lineTotals} {errors} />
				{#if formError}
					<Field.Error>{formError}</Field.Error>
				{/if}
				<Button type="submit" disabled={submitting}>
					{submitting ? 'Saving...' : 'Record transaction'}
				</Button>
			</Field.Group>
		</form>
	{/if}
</div>
