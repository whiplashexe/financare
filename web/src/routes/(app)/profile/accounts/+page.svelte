<script lang="ts">
	import { resolve } from '$app/paths';
	import { accountSubtitle, ACCOUNT_TYPES } from '#lib/account-types.js';
	import { archiveAccount, listAccounts, type AccountList } from '#lib/api/accounts.js';
	import { ApiError } from '#lib/api/error.js';
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatMoney } from '#lib/format.js';
	import Archive from '@lucide/svelte/icons/archive';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount } from 'svelte';

	let data = $state<AccountList | null>(null);
	let failed = $state(false);
	let confirming = $state<string | null>(null);
	let archiving = $state(false);
	let error = $state<string | null>(null);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);

	const load = async () => {
		failed = false;
		try {
			data = await listAccounts();
		} catch {
			failed = true;
		}
	};

	const archive = async (id: string) => {
		archiving = true;
		error = null;
		try {
			await archiveAccount(id);
			confirming = null;
			await load();
		} catch (cause) {
			error = cause instanceof ApiError ? cause.message : 'Something went wrong';
		} finally {
			archiving = false;
		}
	};

	const ask = (id: string) => {
		confirming = id;
		error = null;
	};

	onMount(load);
</script>

<svelte:head>
	<title>Accounts · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="flex-1 text-xl font-bold">Accounts</h1>
		<Button size="sm" href={resolve('/(app)/profile/accounts/new')}>
			<Plus />
			Add
		</Button>
	</div>

	{#if failed}
		<div class="flex flex-col items-center gap-3">
			<p class="text-muted-foreground">Failed to load your accounts</p>
			<Button variant="outline" onclick={load}>Try again</Button>
		</div>
	{:else if !data}
		<p class="text-muted-foreground">Loading...</p>
	{:else}
		<div class="flex flex-col gap-1 rounded-3xl border border-border bg-card p-5">
			<p class="text-sm text-muted-foreground">Total balance</p>
			<p class="text-3xl font-bold">{formatMoney({ amount: data.total_balance, hidden })}</p>
		</div>

		{#if data.accounts.length === 0}
			<p class="rounded-3xl border border-dashed p-6 text-center text-muted-foreground">
				No account yet
			</p>
		{:else}
			<ul class="flex flex-col gap-3">
				{#each data.accounts as account (account.id)}
					{@const Icon = ACCOUNT_TYPES[account.type].icon}
					<li class="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4">
						<div class="flex items-center gap-3">
							<Icon class="size-5 shrink-0 text-muted-foreground" />
							<div class="min-w-0 flex-1">
								<p class="truncate font-semibold">{account.name}</p>
								<p class="truncate text-sm text-muted-foreground">{accountSubtitle(account)}</p>
							</div>
							<p class="font-semibold">
								{formatMoney({ amount: account.current_balance, hidden })}
							</p>
							<Button
								variant="ghost"
								size="icon"
								aria-label="Archive {account.name}"
								disabled={archiving}
								onclick={() => ask(account.id)}
							>
								<Archive />
							</Button>
						</div>
						{#if confirming === account.id}
							<div class="flex flex-col gap-3">
								<p class="text-sm">
									Archive "{account.name}"? Its transaction history stays available.
								</p>
								{#if error}
									<p role="alert" class="text-sm text-destructive">{error}</p>
								{/if}
								<div class="flex gap-2">
									<Button
										variant="outline"
										disabled={archiving}
										onclick={() => (confirming = null)}
									>
										Cancel
									</Button>
									<Button
										variant="destructive"
										disabled={archiving}
										onclick={() => archive(account.id)}
									>
										{archiving ? 'Archiving...' : 'Archive'}
									</Button>
								</div>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>
