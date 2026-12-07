<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import {
		createOneTimePlan,
		createRecurringPlan,
		updateOneTimePlan,
		updateRecurringPlan,
		type Frequency,
		type OneTimePlan,
		type RecurringPlan
	} from '#lib/api/plans.js';
	import { auth } from '#lib/auth.svelte.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import AccountPicker from '#lib/components/account-picker.svelte';
	import ChipGroup from '#lib/components/chip-group.svelte';
	import TransactionItems from '#lib/components/transaction-items.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { toDigits, withDots } from '#lib/format.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import { dayKeyOf, repeatLabel } from '#lib/plan-projection.js';
	import {
		offsetLabel,
		ONE_TIME_OFFSETS,
		oneTimeSchema,
		RECURRING_OFFSETS,
		recurringSchema,
		toOneTimeInput,
		toRecurringCreate
	} from '#lib/plan-schema.js';
	import { applyRates, fromApiItems, itemsTotal, type ItemValues } from '#lib/transaction-items.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Repeat from '@lucide/svelte/icons/repeat';
	import { onMount, untrack } from 'svelte';

	let { recurringPlan, oneTimePlan }: { recurringPlan?: RecurringPlan; oneTimePlan?: OneTimePlan } =
		$props();

	const editRecurring = untrack(() => recurringPlan);
	const editOneTime = untrack(() => oneTimePlan);
	const existing = editRecurring ?? editOneTime;
	const title = existing ? 'Edit plan' : 'New plan';
	const backHref = existing
		? resolve('/(app)/plans/[kind]/[id]', {
				kind: editRecurring ? 'recurring' : 'one-time',
				id: existing.id
			})
		: resolve('/(app)/plans');

	const KINDS = [
		{ value: 'recurring', label: 'Recurring', hint: 'Repeats on a schedule', icon: Repeat },
		{ value: 'one-time', label: 'One-time', hint: 'A single expense', icon: CalendarCheck }
	] as const;

	const FREQUENCIES: { value: Frequency; label: string }[] = [
		{ value: 'DAILY', label: 'Daily' },
		{ value: 'WEEKLY', label: 'Weekly' },
		{ value: 'MONTHLY', label: 'Monthly' },
		{ value: 'YEARLY', label: 'Yearly' }
	];

	const FIELDS = [
		'name',
		'type',
		'amount',
		'target_amount',
		'account_id',
		'source_account_id',
		'category_id',
		'frequency',
		'interval',
		'date',
		'start_date',
		'end_date',
		'location',
		'note',
		'reminder_offsets',
		'items'
	];

	const today = dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone });
	const requested = page.url.searchParams.get('date') ?? '';

	let kind = $state<'recurring' | 'one-time'>(
		editOneTime || (!existing && page.url.searchParams.get('kind') === 'one-time')
			? 'one-time'
			: 'recurring'
	);
	const amountOf = editRecurring?.amount ?? editOneTime?.target_amount;
	const minDate = editOneTime && editOneTime.date < today ? editOneTime.date : today;

	let values = $state({
		name: existing?.name ?? '',
		type: editRecurring?.type ?? ('OUTCOME' as 'INCOME' | 'OUTCOME'),
		amount: amountOf ? String(amountOf) : '',
		account_id: editRecurring?.account_id ?? '',
		source_account_id: editOneTime?.source_account_id ?? '',
		category_id: editRecurring?.category_id ?? '',
		frequency: (editRecurring?.frequency ?? 'MONTHLY') as string,
		interval: String(editRecurring?.interval ?? 1),
		date: editOneTime?.date ?? (requested >= today ? requested : today),
		start_date: editRecurring?.start_date ?? today,
		end_date: editRecurring?.end_date ?? '',
		location: editOneTime?.location ?? '',
		note: editOneTime?.note ?? '',
		recurring_offsets: [...(editRecurring?.reminder_offsets ?? [0])],
		one_time_offsets: [...(editOneTime?.reminder_offsets ?? [1])],
		auto_record: editRecurring?.auto_record ?? false,
		items: existing ? fromApiItems(existing.items) : ([] as ItemValues[])
	});
	let accounts = $state<Account[] | null>(null);
	let categories = $state<Category[]>([]);
	let loadFailed = $state(false);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	let recurring = $derived(kind === 'recurring');
	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let offsets = $derived(recurring ? values.recurring_offsets : values.one_time_offsets);
	let amountKey = $derived(recurring ? 'amount' : 'target_amount');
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

	const toggleOffset = (offset: number) => {
		const next = offsets.includes(offset)
			? offsets.filter((item) => item !== offset)
			: [...offsets, offset];
		if (recurring) values.recurring_offsets = next;
		else values.one_time_offsets = next;
	};

	const send = () => {
		const items = values.items.map((item, index) => ({
			...item,
			total_price: lineTotals[index]
		}));
		if (recurring) {
			const parsed = recurringSchema(editRecurring ? '' : today).safeParse({
				...values,
				items,
				reminder_offsets: values.recurring_offsets
			});
			if (!parsed.success) return void (errors = fromZod(parsed.error));
			const input = toRecurringCreate(parsed.data);
			if (!editRecurring) return createRecurringPlan(input);
			const { start_date: _, end_date, ...rest } = input;
			return updateRecurringPlan(editRecurring.id, { ...rest, end_date: end_date ?? null });
		}
		const parsed = oneTimeSchema(minDate).safeParse({
			...values,
			items,
			target_amount: values.amount,
			reminder_offsets: values.one_time_offsets
		});
		if (!parsed.success) return void (errors = fromZod(parsed.error));
		return editOneTime
			? updateOneTimePlan(editOneTime.id, toOneTimeInput(parsed.data))
			: createOneTimePlan(toOneTimeInput(parsed.data));
	};

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;
		errors = {};
		submitting = true;
		try {
			const request = send();
			if (!request) return;
			await request;
			await goto(existing ? backHref : `${resolve('/(app)/plans')}?kind=${kind}`, {
				replaceState: !!existing
			});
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
			Add an account before creating a plan
		</p>
	{:else}
		<form onsubmit={submit} novalidate>
			<Field.Group>
				{#if !existing}
					<div class="grid grid-cols-2 gap-3">
						{#each KINDS as item (item.value)}
							{@const Icon = item.icon}
							{@const selected = kind === item.value}
							<button
								type="button"
								aria-pressed={selected}
								onclick={() => {
									kind = item.value;
									errors = {};
									formError = null;
								}}
								class={[
									'flex min-w-0 flex-col items-center gap-2 rounded-3xl border p-4 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
									selected ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'
								]}
							>
								<Icon class="size-6" />
								<span>{item.label}</span>
								<span class="text-center text-xs font-normal opacity-60">{item.hint}</span>
							</button>
						{/each}
					</div>
				{/if}

				<div class="grid items-start gap-8 sm:grid-cols-2 sm:gap-5">
					<Field.Field data-invalid={!!errors.name}>
						<Field.Label for="name">Name</Field.Label>
						<Input
							id="name"
							maxlength={100}
							placeholder={recurring ? 'Rent' : 'Annual insurance'}
							bind:value={values.name}
							aria-invalid={!!errors.name}
						/>
						{#if errors.name}
							<Field.Error>{errors.name}</Field.Error>
						{/if}
					</Field.Field>
					<Field.Field data-invalid={!!errors[amountKey]}>
						<Field.Label for="amount">{recurring ? 'Amount' : 'Funds to prepare'}</Field.Label>
						<Input
							id="amount"
							inputmode="numeric"
							placeholder="0"
							bind:value={() => withDots(values.amount), (text) => (values.amount = toDigits(text))}
							aria-invalid={!!errors[amountKey]}
						/>
						{#if errors[amountKey]}
							<Field.Error>{errors[amountKey]}</Field.Error>
						{/if}
					</Field.Field>
				</div>

				{#if recurring}
					<ChipGroup
						label="Type"
						options={[
							{ value: 'OUTCOME', label: 'Outcome' },
							{ value: 'INCOME', label: 'Income' }
						]}
						bind:value={
							() => values.type,
							(next) => {
								values.type = next as 'INCOME' | 'OUTCOME';
								values.category_id = '';
							}
						}
					/>
				{/if}

				<TransactionItems bind:items={values.items} totals={lineTotals} {errors} />

				{#if recurring}
					<AccountPicker
						label="Account"
						{accounts}
						{hidden}
						bind:value={values.account_id}
						error={errors.account_id}
					/>
					<ChipGroup
						label="Category (optional)"
						options={categoryOptions}
						bind:value={values.category_id}
						error={errors.category_id}
						allowClear
					/>
					<ChipGroup
						label="Repeats"
						options={FREQUENCIES}
						bind:value={values.frequency}
						error={errors.frequency}
					/>
					<Field.Field data-invalid={!!errors.interval}>
						<Field.Label for="interval">Every</Field.Label>
						<Input
							id="interval"
							inputmode="numeric"
							class="max-w-24 text-center"
							bind:value={
								() => values.interval,
								(text) => (values.interval = text.replace(/\D/g, '').slice(0, 3))
							}
							aria-invalid={!!errors.interval}
						/>
						<Field.Description>
							{repeatLabel({
								frequency: values.frequency as Frequency,
								interval: Number(values.interval) || 1
							})}
						</Field.Description>
						{#if errors.interval}
							<Field.Error>{errors.interval}</Field.Error>
						{/if}
					</Field.Field>
					<div class="grid items-start gap-8 sm:grid-cols-2 sm:gap-5">
						{#if !editRecurring}
							<Field.Field data-invalid={!!errors.start_date}>
								<Field.Label for="start_date">Start date</Field.Label>
								<Input
									id="start_date"
									type="date"
									min={today}
									bind:value={values.start_date}
									aria-invalid={!!errors.start_date}
								/>
								{#if errors.start_date}
									<Field.Error>{errors.start_date}</Field.Error>
								{/if}
							</Field.Field>
						{/if}
						<Field.Field data-invalid={!!errors.end_date}>
							<Field.Label for="end_date">End date (optional)</Field.Label>
							<Input
								id="end_date"
								type="date"
								min={values.start_date}
								bind:value={values.end_date}
								aria-invalid={!!errors.end_date}
							/>
							{#if errors.end_date}
								<Field.Error>{errors.end_date}</Field.Error>
							{/if}
						</Field.Field>
					</div>
				{:else}
					<Field.Field data-invalid={!!errors.date}>
						<Field.Label for="date">Date</Field.Label>
						<Input
							id="date"
							type="date"
							min={minDate}
							bind:value={values.date}
							aria-invalid={!!errors.date}
						/>
						{#if errors.date}
							<Field.Error>{errors.date}</Field.Error>
						{/if}
					</Field.Field>
					<AccountPicker
						label="Source account (optional)"
						{accounts}
						{hidden}
						bind:value={values.source_account_id}
						error={errors.source_account_id}
						allowClear
					/>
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
				{/if}

				<Field.Field data-invalid={!!errors.reminder_offsets}>
					<Field.Title>Remind me</Field.Title>
					<div role="group" aria-label="Remind me" class="flex flex-wrap gap-2">
						{#each recurring ? RECURRING_OFFSETS : ONE_TIME_OFFSETS as offset (offset)}
							<Button
								type="button"
								size="sm"
								variant={offsets.includes(offset) ? 'default' : 'outline'}
								aria-pressed={offsets.includes(offset)}
								onclick={() => toggleOffset(offset)}
							>
								{offsetLabel(offset)}
							</Button>
						{/each}
					</div>
					{#if errors.reminder_offsets}
						<Field.Error>{errors.reminder_offsets}</Field.Error>
					{/if}
				</Field.Field>

				{#if recurring}
					<label class="flex items-center justify-between gap-4">
						<span>
							<span class="block font-semibold">Auto-record</span>
							<span class="block text-sm text-muted-foreground">
								Record the transaction automatically on the due date
							</span>
						</span>
						<input
							type="checkbox"
							class="size-5 accent-primary"
							bind:checked={values.auto_record}
						/>
					</label>
				{/if}

				{#if formError}
					<Field.Error>{formError}</Field.Error>
				{/if}

				<Button type="submit" disabled={submitting}>
					{submitting ? 'Saving...' : existing ? 'Save changes' : 'Save plan'}
				</Button>
			</Field.Group>
		</form>
	{/if}
</div>
