<script lang="ts">
	import { listAccounts, type AccountList } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import { getDashboard, type Dashboard } from '#lib/api/dashboard.js';
	import { listOneTimePlans, listRecurringPlans } from '#lib/api/plans.js';
	import { auth } from '#lib/auth.svelte.js';
	import AccountGrid from '#lib/components/dashboard/account-grid.svelte';
	import BalanceCard from '#lib/components/dashboard/balance-card.svelte';
	import ActionNeededList from '#lib/components/dashboard/action-needed-list.svelte';
	import UpcomingList from '#lib/components/dashboard/upcoming-list.svelte';
	import RecentTransactions from '#lib/components/dashboard/recent-transactions.svelte';
	import MonthSummary from '#lib/components/dashboard/month-summary.svelte';
	import ProfileBadge from '#lib/components/profile-badge.svelte';
	import ThemeMenu from '#lib/components/theme-menu.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { greeting } from '#lib/format.js';
	import { dayKeyOf, prepareSummary, type Prepare } from '#lib/plan-projection.js';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import { onMount } from 'svelte';

	let data = $state<AccountList | null>(null);
	let failed = $state(false);
	let toggleError = $state(false);
	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);

	const load = async () => {
		failed = false;
		try {
			data = await listAccounts();
		} catch {
			failed = true;
		}
	};

	let dashboard = $state<Dashboard | null>(null);
	let dashboardFailed = $state(false);
	let prepare = $state<Prepare | null>(null);
	let today = $derived(dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone }));

	const loadDashboard = async () => {
		dashboardFailed = false;
		try {
			dashboard = await getDashboard();
		} catch {
			dashboardFailed = true;
		}
	};

	const loadPrepare = async () => {
		try {
			const [recurring, oneTime] = await Promise.all([listRecurringPlans(), listOneTimePlans()]);
			prepare = prepareSummary({ recurring, oneTime, today });
		} catch {
			prepare = null;
		}
	};

	let categories = $state<Category[]>([]);

	const loadCategories = async () => {
		try {
			categories = await listCategories();
		} catch {
			categories = [];
		}
	};

	const toggleHidden = async () => {
		toggleError = false;
		try {
			await auth.setHideBalance(!hidden);
		} catch {
			toggleError = true;
		}
	};

	onMount(() => {
		load();
		loadDashboard();
		loadPrepare();
		loadCategories();
	});
</script>

<div class="flex flex-col gap-6">
	<div class="flex items-center justify-between">
		<div>
			<p class="text-sm text-muted-foreground">{greeting()}</p>
			<h1 class="text-xl font-bold">{auth.user?.name}</h1>
		</div>
		<div class="flex items-center gap-1">
			<Button
				variant="ghost"
				size="icon"
				onclick={toggleHidden}
				aria-label={hidden ? 'Show balance' : 'Hide balance'}
			>
				{#if hidden}
					<EyeOff />
				{:else}
					<Eye />
				{/if}
			</Button>
			<ThemeMenu />
			<ProfileBadge />
		</div>
	</div>

	{#if toggleError}
		<p class="text-sm text-destructive">Could not update balance visibility</p>
	{/if}

	{#if data}
		<div class="grid gap-6 lg:grid-cols-2 lg:gap-3">
			<BalanceCard total={data.total_balance} {hidden} />
			<AccountGrid accounts={data.accounts} {hidden} />
		</div>
	{:else if failed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load your accounts</p>
			<Button variant="outline" size="sm" onclick={load}>Try again</Button>
		</div>
	{:else}
		<p class="text-center text-muted-foreground">Loading...</p>
	{/if}

	{#if dashboard}
		<MonthSummary summary={dashboard.month_summary} {hidden} {prepare} />
		{#if dashboard.action_needed.length > 0 || dashboard.upcoming_reminders.length > 0}
			<div class="grid gap-6 lg:auto-cols-fr lg:grid-flow-col lg:items-start lg:gap-3">
				{#if dashboard.action_needed.length > 0}
					<ActionNeededList items={dashboard.action_needed} {today} />
				{/if}
				{#if dashboard.upcoming_reminders.length > 0}
					<UpcomingList items={dashboard.upcoming_reminders} {today} {hidden} />
				{/if}
			</div>
		{/if}
		<RecentTransactions
			transactions={dashboard.recent_transactions}
			accounts={data?.accounts ?? []}
			{categories}
			{hidden}
			timeZone={auth.user?.timezone}
		/>
	{:else if dashboardFailed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load monthly summary</p>
			<Button variant="outline" size="sm" onclick={loadDashboard}>Try again</Button>
		</div>
	{/if}
</div>
