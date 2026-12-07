<script lang="ts">
	import {
		getAccountFlow,
		getMonthlyTrend,
		getOutcomeByCategory,
		type AccountFlow,
		type CategoryOutcome,
		type MonthlyTrend
	} from '#lib/api/reports.js';
	import { auth } from '#lib/auth.svelte.js';
	import CategoryBreakdown from '#lib/components/reports/category-breakdown.svelte';
	import SummaryCards from '#lib/components/reports/summary-cards.svelte';
	import TrendChart from '#lib/components/reports/trend-chart.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { previousRange, rangeOf, type PeriodKind } from '#lib/period.js';
	import { dayKeyOf } from '#lib/plan-projection.js';

	const PERIODS: { value: PeriodKind; label: string }[] = [
		{ value: 'this', label: 'This month' },
		{ value: 'last', label: 'Last month' },
		{ value: 'three', label: '3 months' },
		{ value: 'custom', label: 'Custom' }
	];

	const today = dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone });

	let kind = $state<PeriodKind>('this');
	let customFrom = $state(`${today.slice(0, 8)}01`);
	let customTo = $state(today);
	let months = $state(6);
	let period = $state<{
		flow: AccountFlow[];
		before: AccountFlow[];
		categories: CategoryOutcome[];
	} | null>(null);
	let trend = $state<MonthlyTrend[] | null>(null);
	let periodFailed = $state(false);
	let trendFailed = $state(false);
	let attempt = $state(0);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let valid = $derived(kind !== 'custom' || (!!customFrom && !!customTo && customFrom <= customTo));
	let range = $derived(rangeOf({ kind, today, custom: { from: customFrom, to: customTo } }));

	const sum = (rows: AccountFlow[], field: 'income' | 'outcome') =>
		rows.reduce((total, row) => total + row[field], 0);

	$effect(() => {
		void attempt;
		if (!valid) return;
		const current = range;
		let stale = false;
		period = null;
		periodFailed = false;
		Promise.all([
			getAccountFlow(current),
			getAccountFlow(previousRange({ range: current })),
			getOutcomeByCategory(current)
		])
			.then(([flow, before, categories]) => {
				if (!stale) period = { flow, before, categories };
			})
			.catch(() => {
				if (!stale) periodFailed = true;
			});
		return () => (stale = true);
	});

	$effect(() => {
		void attempt;
		const count = months;
		let stale = false;
		trendFailed = false;
		getMonthlyTrend(count)
			.then((result) => {
				if (!stale) trend = result;
			})
			.catch(() => {
				if (!stale) trendFailed = true;
			});
		return () => (stale = true);
	});
</script>

<svelte:head>
	<title>Statistics · Financare</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<h1 class="text-2xl font-bold">Statistics</h1>

	<div class="flex flex-col gap-3">
		<div class="flex flex-wrap gap-2">
			{#each PERIODS as item (item.value)}
				<Button
					size="sm"
					variant={kind === item.value ? 'default' : 'outline'}
					aria-pressed={kind === item.value}
					onclick={() => (kind = item.value)}
				>
					{item.label}
				</Button>
			{/each}
		</div>
		{#if kind === 'custom'}
			<div class="grid gap-3 sm:grid-cols-2">
				<Input type="date" max={today} aria-label="From" bind:value={customFrom} />
				<Input type="date" max={today} aria-label="To" bind:value={customTo} />
			</div>
			{#if !valid}
				<p class="text-sm text-destructive">Start date must not be after end date</p>
			{/if}
		{/if}
	</div>

	{#if periodFailed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load the statistics</p>
			<Button variant="outline" size="sm" onclick={() => attempt++}>Try again</Button>
		</div>
	{:else if !period}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else}
		<section class="flex flex-col gap-3">
			<h2 class="text-lg font-semibold">Summary</h2>
			<SummaryCards
				income={sum(period.flow, 'income')}
				outcome={sum(period.flow, 'outcome')}
				previousIncome={sum(period.before, 'income')}
				previousOutcome={sum(period.before, 'outcome')}
				{hidden}
			/>
		</section>
		<section class="flex flex-col gap-3">
			<h2 class="text-lg font-semibold">Outcome by category</h2>
			<CategoryBreakdown items={period.categories} total={sum(period.flow, 'outcome')} {hidden} />
		</section>
	{/if}

	<section class="flex flex-col gap-3">
		<h2 class="text-lg font-semibold">Monthly trend</h2>
		{#if trendFailed}
			<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
				<p class="text-muted-foreground">Failed to load the trend</p>
				<Button variant="outline" size="sm" onclick={() => attempt++}>Try again</Button>
			</div>
		{:else if trend}
			<TrendChart data={trend} bind:months {hidden} />
		{:else}
			<p class="text-center text-muted-foreground">Loading...</p>
		{/if}
	</section>
</div>
