<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Account } from '#lib/api/accounts.js';
	import type { Category } from '#lib/api/categories.js';
	import type { TransactionSummary, TransactionType } from '#lib/api/dashboard.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import { formatMoney } from '#lib/format.js';
	import { Camera01Icon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	let {
		transactions,
		accounts,
		categories,
		hidden,
		timeZone,
		showDate
	}: {
		transactions: TransactionSummary[];
		accounts: Account[];
		categories: Category[];
		hidden: boolean;
		timeZone?: string;
		showDate: boolean;
	} = $props();

	const TONES: Record<TransactionType, string> = {
		INCOME: 'text-emerald-600 dark:text-emerald-400',
		OUTCOME: 'text-foreground',
		TRANSFER: 'text-muted-foreground'
	};

	const SIGNS: Record<TransactionType, string> = { INCOME: '+', OUTCOME: '-', TRANSFER: '' };

	let accountNames = $derived(new Map(accounts.map((account) => [account.id, account.name])));
	let categoryById = $derived(new Map(categories.map((category) => [category.id, category])));

	const accountName = (id: string | null) => (id ? (accountNames.get(id) ?? 'Archived') : '-');

	const format = (value: string, options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('en-GB', { timeZone, ...options }).format(new Date(value));

	const iconOf = (transaction: TransactionSummary) => {
		const key = categoryById.get(transaction.category_id ?? '')?.icon;
		if (transaction.type !== 'TRANSFER' && key && CATEGORY_ICON[key]) return CATEGORY_ICON[key];
		return TYPE_FALLBACK_ICON[transaction.type];
	};
</script>

<ul>
	{#each transactions as transaction, index (transaction.id)}
		<li class="flex gap-3">
			<div class="w-12 shrink-0 pt-4 text-right">
				<p class="text-sm font-semibold">
					{format(transaction.date, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
				</p>
				{#if showDate}
					<p class="text-xs text-muted-foreground">
						{format(transaction.date, { day: 'numeric', month: 'short' })}
					</p>
				{/if}
			</div>
			<div class="flex flex-col items-center">
				<span class="mt-5 size-2.5 rounded-full bg-primary"></span>
				{#if index < transactions.length - 1}
					<span class="w-px flex-1 bg-border"></span>
				{/if}
			</div>
			<a
				href={resolve('/(app)/transactions/[id]', { id: transaction.id })}
				class="mb-3 flex min-w-0 flex-1 items-center gap-3 rounded-2xl border bg-card p-3 hover:bg-muted"
			>
				<div class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
					<HugeiconsIcon icon={iconOf(transaction)} size={20} />
				</div>
				<div class="min-w-0 flex-1">
					<div class="flex items-center gap-2">
						<p class="truncate font-semibold">{transaction.name}</p>
						{#if transaction.source === 'AUTO'}
							<span class="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">Auto</span>
						{/if}
					</div>
					<p class="truncate text-sm text-muted-foreground">
						{#if transaction.type === 'TRANSFER'}
							{accountName(transaction.account_id)} → {accountName(transaction.to_account_id)}
						{:else}
							{accountName(transaction.account_id)}
						{/if}
					</p>
				</div>
				<div class="flex flex-col items-end gap-1">
					<p class={['font-bold whitespace-nowrap', TONES[transaction.type]]}>
						{SIGNS[transaction.type]}{formatMoney({ amount: transaction.amount, hidden })}
					</p>
					{#if transaction.images_count > 0}
						<p class="flex items-center gap-1 text-sm text-muted-foreground">
							<HugeiconsIcon icon={Camera01Icon} size={14} />
							{transaction.images_count}
						</p>
					{/if}
				</div>
			</a>
		</li>
	{/each}
</ul>
