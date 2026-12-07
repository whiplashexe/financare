<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Plus from '@lucide/svelte/icons/plus';
	import {
		listOneTimePlans,
		listRecurringPlans,
		type OneTimePlan,
		type RecurringPlan
	} from '#lib/api/plans.js';
	import { auth } from '#lib/auth.svelte.js';
	import OneTimeCard from '#lib/components/plans/one-time-card.svelte';
	import RecurringCard from '#lib/components/plans/recurring-card.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { dayKeyOf } from '#lib/plan-projection.js';
	import { onMount } from 'svelte';

	const today = dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone });

	let tab = $state<'recurring' | 'one-time'>(
		page.url.searchParams.get('kind') === 'one-time' ? 'one-time' : 'recurring'
	);
	let recurring = $state<RecurringPlan[] | null>(null);
	let oneTime = $state<OneTimePlan[] | null>(null);
	let failed = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let items = $derived(tab === 'recurring' ? recurring : oneTime);

	const load = async () => {
		failed = false;
		try {
			[recurring, oneTime] = await Promise.all([listRecurringPlans(), listOneTimePlans()]);
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

<svelte:head>
	<title>Plans · Financare</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div class="flex items-center justify-between gap-3">
		<h1 class="text-2xl font-bold">Plans</h1>
		<Button size="sm" href={`${resolve('/(app)/plans/new')}?kind=${tab}`}>
			<Plus />
			Plan
		</Button>
	</div>

	<div class="grid grid-cols-2 gap-2">
		<Button
			variant={tab === 'recurring' ? 'default' : 'outline'}
			aria-pressed={tab === 'recurring'}
			onclick={() => (tab = 'recurring')}
		>
			Recurring
		</Button>
		<Button
			variant={tab === 'one-time' ? 'default' : 'outline'}
			aria-pressed={tab === 'one-time'}
			onclick={() => (tab = 'one-time')}
		>
			One-time
		</Button>
	</div>

	{#if failed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load plans</p>
			<Button variant="outline" size="sm" onclick={load}>Try again</Button>
		</div>
	{:else if !items}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else if items.length === 0}
		<div class="rounded-3xl border border-dashed p-6 text-center">
			<p class="font-semibold">
				{tab === 'recurring' ? 'No recurring plans yet' : 'No one-time plans yet'}
			</p>
			<p class="text-sm text-muted-foreground">
				{tab === 'recurring'
					? 'Add rent, subscriptions, or salary to get reminded on time'
					: 'Plan a big expense and see if your funds are ready'}
			</p>
		</div>
	{:else}
		<ul class="grid items-start gap-3 md:grid-cols-2">
			{#if tab === 'recurring'}
				{#each recurring ?? [] as plan (plan.id)}
					<RecurringCard {plan} {today} {hidden} />
				{/each}
			{:else}
				{#each oneTime ?? [] as plan (plan.id)}
					<OneTimeCard {plan} {today} {hidden} />
				{/each}
			{/if}
		</ul>
	{/if}
</div>
