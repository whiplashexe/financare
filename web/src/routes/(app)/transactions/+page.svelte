<script module lang="ts">
	let remembered: string | null = null;
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import type { TransactionSummary } from '#lib/api/dashboard.js';
	import {
		listOneTimePlans,
		listRecurringPlans,
		type OneTimePlan,
		type RecurringPlan
	} from '#lib/api/plans.js';
	import { listTransactions } from '#lib/api/transactions.js';
	import { auth } from '#lib/auth.svelte.js';
	import DateStrip from '#lib/components/transactions/date-strip.svelte';
	import Timeline from '#lib/components/transactions/timeline.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { formatMoney } from '#lib/format.js';
	import { buildDays, dayKeyOf, dayTitle, plansByDay } from '#lib/plan-projection.js';
	import Plus from '@lucide/svelte/icons/plus';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { onMount, untrack } from 'svelte';

	const timeZone = auth.user?.timezone;
	const today = dayKeyOf({ date: new Date(), timeZone });
	const days = buildDays({ today, past: 180, future: 30 });
	const lastDay = days[days.length - 1].key;

	let selected = $state(remembered ?? today);

	$effect(() => {
		remembered = selected;
	});
	let searching = $state(false);
	let text = $state('');
	let query = $state('');
	let transactions = $state<TransactionSummary[] | null>(null);
	let failed = $state(false);
	let accounts = $state<Account[]>([]);
	let categories = $state<Category[]>([]);
	let recurring = $state<RecurringPlan[]>([]);
	let oneTime = $state<OneTimePlan[]>([]);
	let latest = 0;

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let isSearch = $derived(searching && query.length > 0);
	let isFuture = $derived(!isSearch && selected > today);
	let planMap = $derived(plansByDay({ recurring, oneTime, from: today, to: lastDay }));
	let marked = $derived(new Set(planMap.keys()));
	let plans = $derived([
		...(planMap.get(selected)?.recurring ?? []).map((plan) => ({
			id: plan.id,
			name: plan.name,
			kind: 'Recurring',
			sign: plan.type === 'INCOME' ? '+' : '-',
			amount: plan.amount
		})),
		...(planMap.get(selected)?.oneTime ?? []).map((plan) => ({
			id: plan.id,
			name: plan.name,
			kind: 'One-time',
			sign: '-',
			amount: plan.target_amount
		}))
	]);
	let month = $derived(days.find((day) => day.key === selected)?.month ?? '');

	const sum = (type: 'INCOME' | 'OUTCOME') =>
		(transactions ?? [])
			.filter((item) => item.type === type)
			.reduce((total, item) => total + item.amount, 0);

	const load = async () => {
		const current = ++latest;
		transactions = null;
		failed = false;
		if (isFuture) return;
		try {
			const result = await listTransactions(
				isSearch ? { q: query, limit: 50 } : { from: selected, to: selected }
			);
			if (current === latest) transactions = result;
		} catch {
			if (current === latest) failed = true;
		}
	};

	$effect(() => {
		const value = text.trim();
		const timer = setTimeout(() => (query = value), 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		void [selected, query, searching];
		untrack(load);
	});

	const closeSearch = () => {
		searching = false;
		text = '';
		query = '';
	};

	onMount(() => {
		listAccounts()
			.then((result) => (accounts = result.accounts))
			.catch(() => {});
		listCategories()
			.then((result) => (categories = result))
			.catch(() => {});
		listRecurringPlans()
			.then((result) => (recurring = result))
			.catch(() => {});
		listOneTimePlans()
			.then((result) => (oneTime = result))
			.catch(() => {});
	});
</script>

<svelte:head>
	<title>Transactions · Financare</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div class="flex items-center justify-between gap-2">
		{#if searching}
			<Input
				class="flex-1"
				placeholder="Search name, note, or item"
				aria-label="Search transactions"
				autofocus
				bind:value={text}
			/>
			<Button variant="ghost" size="icon" onclick={closeSearch} aria-label="Close search">
				<X />
			</Button>
		{:else}
			<h1 class="text-2xl font-bold">Transactions</h1>
			<Button variant="ghost" size="icon" onclick={() => (searching = true)} aria-label="Search">
				<Search />
			</Button>
		{/if}
	</div>

	{#if !isSearch}
		<div class="flex flex-col gap-3">
			<p class="font-medium text-muted-foreground">{month}</p>
			<DateStrip {days} {today} {marked} bind:selected />
		</div>
	{/if}

	<div class="flex items-center justify-between gap-3">
		<div class="min-w-0">
			<h2 class="truncate text-xl font-bold">
				{isSearch ? `Results for "${query}"` : dayTitle({ key: selected, today })}
			</h2>
			{#if !isSearch && transactions?.length}
				<p class="text-sm text-muted-foreground">
					In {formatMoney({ amount: sum('INCOME'), hidden })} · Out
					{formatMoney({ amount: sum('OUTCOME'), hidden })}
				</p>
			{/if}
		</div>
		{#if isFuture}
			<Button size="sm" href={`${resolve('/(app)/plans/new')}?kind=one-time&date=${selected}`}>
				<Plus />
				Plan
			</Button>
		{:else if !isSearch}
			<Button size="sm" href={`${resolve('/(app)/transactions/new')}?date=${selected}`}>
				<Plus />
				Add
			</Button>
		{/if}
	</div>

	{#if !isSearch && plans.length}
		<section class="flex flex-col gap-3">
			<h3 class="font-semibold text-muted-foreground">Plans</h3>
			<ul class="divide-y rounded-3xl border bg-card">
				{#each plans as plan (plan.id)}
					<li>
						<a
							href={resolve('/(app)/plans/[kind]/[id]', {
								kind: plan.kind === 'Recurring' ? 'recurring' : 'one-time',
								id: plan.id
							})}
							class="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted"
						>
							<div class="min-w-0">
								<p class="truncate font-semibold">{plan.name}</p>
								<p class="text-sm text-muted-foreground">{plan.kind}</p>
							</div>
							<p class="font-bold whitespace-nowrap">
								{plan.sign}{formatMoney({ amount: plan.amount, hidden })}
							</p>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if isFuture}
		{#if !plans.length}
			<div class="rounded-3xl border border-dashed p-6 text-center">
				<p class="font-semibold">Nothing planned</p>
				<p class="text-sm text-muted-foreground">There is no plan for this day</p>
			</div>
		{/if}
	{:else if failed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load transactions</p>
			<Button variant="outline" size="sm" onclick={load}>Try again</Button>
		</div>
	{:else if !transactions}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else if transactions.length === 0}
		<div class="rounded-3xl border border-dashed p-6 text-center">
			<p class="font-semibold">
				{isSearch ? 'No matching transactions' : 'No transactions on this day'}
			</p>
			<p class="text-sm text-muted-foreground">
				{isSearch ? 'Try another keyword' : 'Pick another date or add a transaction'}
			</p>
		</div>
	{:else}
		<Timeline {transactions} {accounts} {categories} {hidden} {timeZone} showDate={isSearch} />
	{/if}
</div>
