<script lang="ts">
	import { resolve } from '$app/paths';
	import { ApiError } from '#lib/api/error.js';
	import {
		listTrash,
		purgeTransaction,
		restoreTransaction,
		type TrashedTransaction
	} from '#lib/api/transactions.js';
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatMoney } from '#lib/format.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount } from 'svelte';

	const DAY_MS = 24 * 60 * 60 * 1000;
	const SIGNS = { INCOME: '+', OUTCOME: '-', TRANSFER: '' } as const;

	let items = $state<TrashedTransaction[] | null>(null);
	let failed = $state(false);
	let busy = $state<string | null>(null);
	let confirming = $state<string | null>(null);
	let error = $state<string | null>(null);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);

	const load = async () => {
		failed = false;
		try {
			items = await listTrash();
		} catch {
			failed = true;
		}
	};

	const run = async (id: string, action: (id: string) => Promise<unknown>) => {
		busy = id;
		error = null;
		try {
			await action(id);
			confirming = null;
			await load();
		} catch (cause) {
			error = cause instanceof ApiError ? cause.message : 'Something went wrong';
		} finally {
			busy = null;
		}
	};

	const daysLeft = (value: string) =>
		Math.max(Math.ceil((new Date(value).getTime() - Date.now()) / DAY_MS), 0);

	const leftLabel = (days: number) =>
		days === 0 ? 'Deleted today' : `Deleted in ${days} ${days === 1 ? 'day' : 'days'}`;

	const formatDeleted = (value: string) =>
		new Intl.DateTimeFormat('en-GB', {
			timeZone: auth.user?.timezone,
			day: 'numeric',
			month: 'short'
		}).format(new Date(value));

	onMount(load);
</script>

<svelte:head>
	<title>Trash · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="flex-1 text-xl font-bold">Trash</h1>
	</div>

	<p class="text-sm text-muted-foreground">
		Deleted transactions stay here for 30 days, then are removed for good.
	</p>

	{#if error}
		<p role="alert" class="text-sm text-destructive">{error}</p>
	{/if}

	{#if failed}
		<div class="flex flex-col items-center gap-3">
			<p class="text-muted-foreground">Failed to load trash</p>
			<Button variant="outline" onclick={load}>Try again</Button>
		</div>
	{:else if !items}
		<p class="text-muted-foreground">Loading...</p>
	{:else if items.length === 0}
		<div class="rounded-3xl border border-dashed p-6 text-center">
			<p class="font-semibold">Trash is empty</p>
			<p class="text-sm text-muted-foreground">Transactions you delete will show up here</p>
		</div>
	{:else}
		<ul class="flex flex-col gap-3">
			{#each items as transaction (transaction.id)}
				{@const days = daysLeft(transaction.permanent_delete_at)}
				<li class="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4">
					<div class="flex items-center justify-between gap-3">
						<div class="min-w-0">
							<p class="truncate font-semibold">{transaction.name}</p>
							<p class="text-xs text-muted-foreground">
								Removed {formatDeleted(transaction.deleted_at)} ·
								<span class={days <= 3 ? 'text-destructive' : ''}>{leftLabel(days)}</span>
							</p>
						</div>
						<p class="font-bold whitespace-nowrap">
							{SIGNS[transaction.type]}{formatMoney({ amount: transaction.amount, hidden })}
						</p>
					</div>
					{#if confirming === transaction.id}
						<p class="text-sm">
							"{transaction.name}" and its photos will be removed for good. This cannot be undone.
						</p>
						<div class="flex gap-2">
							<Button variant="outline" disabled={!!busy} onclick={() => (confirming = null)}>
								Cancel
							</Button>
							<Button
								variant="destructive"
								disabled={!!busy}
								onclick={() => run(transaction.id, purgeTransaction)}
							>
								Delete forever
							</Button>
						</div>
					{:else}
						<div class="flex gap-2">
							<Button disabled={!!busy} onclick={() => run(transaction.id, restoreTransaction)}>
								{busy === transaction.id ? 'Working...' : 'Restore'}
							</Button>
							<Button
								variant="outline"
								class="text-destructive"
								disabled={!!busy}
								onclick={() => (confirming = transaction.id)}
							>
								Delete forever
							</Button>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>
