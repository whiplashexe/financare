<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import { ApiError } from '#lib/api/error.js';
	import {
		cancelOneTimePlan,
		completeOneTimePlan,
		deleteOneTimePlan,
		deleteRecurringPlan,
		getOneTimePlan,
		getRecurringPlan,
		pauseRecurringPlan,
		resumeRecurringPlan,
		skipOccurrence,
		type OneTimePlanDetail,
		type RecurringPlanDetail
	} from '#lib/api/plans.js';
	import { auth } from '#lib/auth.svelte.js';
	import StatusBadge from '#lib/components/plans/status-badge.svelte';
	import Timeline from '#lib/components/transactions/timeline.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatMoney } from '#lib/format.js';
	import { dayKeyOf, dueLabel, formatDayKey, repeatLabel } from '#lib/plan-projection.js';
	import { offsetLabel } from '#lib/plan-schema.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount } from 'svelte';

	const STATUS = { PLANNED: 'Planned', DONE: 'Done', MISSED: 'Missed', CANCELLED: 'Cancelled' };
	const OUTCOMES = { CONFIRMED: 'Recorded', SKIPPED: 'Skipped', AUTO_RECORDED: 'Auto-recorded' };

	const kind = page.params.kind === 'one-time' ? 'one-time' : 'recurring';
	const id = page.params.id!;
	const today = dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone });

	let recurring = $state<RecurringPlanDetail | null>(null);
	let oneTime = $state<OneTimePlanDetail | null>(null);
	let accounts = $state<Account[]>([]);
	let categories = $state<Category[]>([]);
	let loadError = $state<string | null>(null);
	let actionError = $state<string | null>(null);
	let busy = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let plan = $derived(recurring ?? oneTime);
	let open = $derived(oneTime?.status === 'PLANNED' || oneTime?.status === 'MISSED');

	const accountName = (accountId: string | null) =>
		accountId ? (accounts.find((item) => item.id === accountId)?.name ?? 'Archived') : null;

	let rows = $derived.by(() => {
		if (!plan) return [];
		const reminders = plan.reminder_offsets.map(offsetLabel).join(', ');
		if (recurring) {
			return [
				['Account', accountName(recurring.account_id) ?? '-'],
				['Category', categories.find((item) => item.id === recurring!.category_id)?.name ?? '-'],
				['Started', formatDayKey(recurring.start_date)],
				['Ends', recurring.end_date ? formatDayKey(recurring.end_date) : 'No end date'],
				['Reminders', reminders],
				['Auto-record', recurring.auto_record ? 'On' : 'Off']
			];
		}
		return [
			['Source account', accountName(oneTime!.source_account_id) ?? 'Total balance'],
			['Location', oneTime!.location ?? '-'],
			['Note', oneTime!.note ?? '-'],
			['Reminders', reminders]
		];
	});

	const load = async () => {
		loadError = null;
		try {
			if (kind === 'recurring') recurring = await getRecurringPlan(id);
			else oneTime = await getOneTimePlan(id);
		} catch (error) {
			loadError =
				error instanceof ApiError && error.status === 404
					? 'This plan no longer exists'
					: 'Failed to load this plan';
		}
	};

	const run = async (action: () => Promise<unknown>, after: () => Promise<unknown> = load) => {
		busy = true;
		actionError = null;
		try {
			await action();
			await after();
		} catch (error) {
			actionError = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			busy = false;
		}
	};

	const remove = () => {
		if (!confirm(`Delete "${plan?.name}"? Recorded transactions are kept.`)) return;
		run(
			() => (kind === 'recurring' ? deleteRecurringPlan(id) : deleteOneTimePlan(id)),
			() => goto(`${resolve('/(app)/plans')}?kind=${kind}`, { replaceState: true })
		);
	};

	const skip = () => {
		const due = recurring?.next_due_date;
		if (!due) return;
		if (!confirm(`Skip ${formatDayKey(due)}? No transaction will be recorded.`)) return;
		run(() => skipOccurrence(id, due));
	};

	const cancel = () => {
		if (!confirm(`Cancel "${plan?.name}"? Reminders will stop.`)) return;
		run(() => cancelOneTimePlan(id));
	};

	const markDone = () => {
		if (!confirm('Mark this plan done without recording a transaction?')) return;
		run(() => completeOneTimePlan(id));
	};

	onMount(() => {
		load();
		listAccounts()
			.then((result) => (accounts = result.accounts))
			.catch(() => {});
		listCategories()
			.then((result) => (categories = result))
			.catch(() => {});
	});
</script>

<svelte:head>
	<title>Plan · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-5">
	<div class="flex items-center gap-2">
		<Button
			variant="ghost"
			size="icon"
			href={`${resolve('/(app)/plans')}?kind=${kind}`}
			aria-label="Back"
		>
			<ArrowLeft />
		</Button>
		<h1 class="truncate text-xl font-bold">{plan?.name ?? 'Plan'}</h1>
	</div>

	{#if loadError}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">{loadError}</p>
			<Button variant="outline" size="sm" onclick={load}>Try again</Button>
		</div>
	{:else if !plan}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else}
		<div class="flex flex-col gap-1 rounded-3xl border bg-card p-5">
			<div class="flex items-center gap-2">
				{#if recurring}
					<StatusBadge label={recurring.type === 'INCOME' ? 'Income' : 'Outcome'} />
					{#if recurring.status !== 'ACTIVE'}
						<StatusBadge label={recurring.status === 'PAUSED' ? 'Paused' : 'Ended'} />
					{/if}
				{:else if oneTime}
					<StatusBadge
						label={STATUS[oneTime.status]}
						tone={oneTime.status === 'MISSED'
							? 'warn'
							: oneTime.status === 'DONE'
								? 'good'
								: 'mute'}
					/>
				{/if}
			</div>
			<p class="text-3xl font-bold">
				{formatMoney({ amount: recurring?.amount ?? oneTime!.target_amount, hidden })}
			</p>
			{#if recurring}
				<p class="text-muted-foreground">{repeatLabel(recurring)}</p>
				{#if recurring.next_due_date && recurring.status === 'ACTIVE'}
					<p class="mt-2 font-semibold">
						{formatDayKey(recurring.next_due_date)} · {dueLabel({
							key: recurring.next_due_date,
							today
						})}
					</p>
				{/if}
			{:else if oneTime}
				<p class="mt-2 font-semibold">
					{formatDayKey(oneTime.date)}{open ? ` · ${dueLabel({ key: oneTime.date, today })}` : ''}
				</p>
			{/if}
		</div>

		{#if recurring?.needs_account_change}
			<p class="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
				The account for this plan was archived. Edit the plan to choose a different account.
			</p>
		{/if}

		{#if oneTime?.funding}
			<div class="rounded-3xl border bg-card p-5">
				<p
					class={[
						'font-semibold',
						oneTime.funding.sufficient
							? 'text-emerald-600 dark:text-emerald-400'
							: 'text-destructive'
					]}
				>
					{oneTime.funding.sufficient ? 'Funds sufficient' : 'Funds insufficient'}
				</p>
				{#if !hidden}
					<p class="text-sm text-muted-foreground">
						Available {formatMoney({ amount: oneTime.funding.available })}
						{#if !oneTime.funding.sufficient}
							· Short {formatMoney({ amount: oneTime.funding.shortfall })}
						{/if}
					</p>
				{/if}
			</div>
		{/if}

		<dl class="divide-y rounded-3xl border bg-card px-4">
			{#each rows as [label, value] (label)}
				<div class="flex items-start justify-between gap-4 py-3">
					<dt class="text-muted-foreground">{label}</dt>
					<dd class="text-right font-medium">{value}</dd>
				</div>
			{/each}
		</dl>

		{#if plan.items.length}
			<div class="rounded-3xl border bg-card px-4 py-2">
				<h2 class="py-2 font-semibold">Items</h2>
				<ul class="divide-y">
					{#each plan.items as item, index (index)}
						<li class="flex items-center justify-between gap-3 py-2">
							<p class="min-w-0">
								{item.kind === 'ITEM'
									? `${item.name} · ${item.quantity}${item.unit ? ` ${item.unit}` : ''}`
									: `${item.kind === 'TAX' ? 'Tax' : 'Service'} ${item.rate ?? ''}%`}
							</p>
							<p class="font-semibold whitespace-nowrap">
								{formatMoney({ amount: item.total_price, hidden })}
							</p>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		<div class="flex flex-col gap-2">
			{#if recurring?.status === 'ACTIVE' && recurring.next_due_date}
				<Button href={resolve('/(app)/plans/[kind]/[id]/record', { kind, id })}>
					{recurring.type === 'INCOME' ? 'Already received' : 'Already paid'}
				</Button>
				<Button variant="secondary" disabled={busy} onclick={skip}>Skip this period</Button>
			{/if}
			{#if open}
				<Button href={resolve('/(app)/plans/[kind]/[id]/record', { kind, id })}>
					Record outcome
				</Button>
				<Button variant="secondary" disabled={busy} onclick={markDone}>Just mark done</Button>
			{/if}
			<div class="flex flex-wrap gap-2 *:flex-1">
				{#if recurring?.status === 'ACTIVE'}
					<Button
						variant="outline"
						disabled={busy}
						onclick={() => run(() => pauseRecurringPlan(id))}
					>
						Pause
					</Button>
				{/if}
				{#if recurring?.status === 'PAUSED'}
					<Button
						variant="outline"
						disabled={busy}
						onclick={() => run(() => resumeRecurringPlan(id))}
					>
						Resume
					</Button>
				{/if}
				{#if (recurring && recurring.status !== 'ENDED') || open}
					<Button variant="outline" href={resolve('/(app)/plans/[kind]/[id]/edit', { kind, id })}>
						Edit
					</Button>
				{/if}
				{#if open}
					<Button variant="outline" disabled={busy} onclick={cancel}>Cancel plan</Button>
				{/if}
				<Button variant="outline" class="text-destructive" disabled={busy} onclick={remove}>
					Delete
				</Button>
			</div>
			{#if actionError}
				<p class="text-center text-sm text-destructive">{actionError}</p>
			{/if}
		</div>

		{#if recurring?.occurrences.length}
			<div class="flex flex-col gap-2">
				<h2 class="text-lg font-bold">History</h2>
				<ul class="divide-y rounded-3xl border bg-card px-4">
					{#each recurring.occurrences as occurrence (occurrence.due_date)}
						<li class="flex items-center justify-between gap-3 py-3">
							<span class="text-muted-foreground">{formatDayKey(occurrence.due_date)}</span>
							<span class="font-medium">{OUTCOMES[occurrence.outcome]}</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if plan.transactions.length}
			<div class="flex flex-col gap-2">
				<h2 class="text-lg font-bold">Transactions</h2>
				<Timeline
					transactions={plan.transactions}
					{accounts}
					{categories}
					{hidden}
					timeZone={auth.user?.timezone}
					showDate
				/>
			</div>
		{/if}
	{/if}
</div>
