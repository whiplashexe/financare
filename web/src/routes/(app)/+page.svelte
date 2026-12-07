<script lang="ts">
	import { listAccounts, type AccountList } from '#lib/api/accounts.js';
	import { getDashboard, type Dashboard } from '#lib/api/dashboard.js';
	import { listOneTimePlans, listRecurringPlans } from '#lib/api/plans.js';
	import { auth } from '#lib/auth.svelte.js';
	import AccountGrid from '#lib/components/dashboard/account-grid.svelte';
	import BalanceCard from '#lib/components/dashboard/balance-card.svelte';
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
			const today = dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone });
			prepare = prepareSummary({ recurring, oneTime, today });
		} catch {
			prepare = null;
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
	{:else if dashboardFailed}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">Failed to load monthly summary</p>
			<Button variant="outline" size="sm" onclick={loadDashboard}>Try again</Button>
		</div>
	{/if}
</div>
