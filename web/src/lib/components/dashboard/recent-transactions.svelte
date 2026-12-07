<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Account } from '#lib/api/accounts.js';
	import type { Category } from '#lib/api/categories.js';
	import type { TransactionSummary, TransactionType } from '#lib/api/dashboard.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import { formatMoney } from '#lib/format.js';
	import { dayKeyOf } from '#lib/plan-projection.js';
	import { Camera01Icon, TransactionIcon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	let {
		transactions,
		accounts,
		categories,
		hidden,
		timeZone
	}: {
		transactions: TransactionSummary[];
		accounts: Account[];
		categories: Category[];
		hidden: boolean;
		timeZone?: string;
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

	const formatWhen = (value: string) => {
		const date = new Date(value);
		const today = dayKeyOf({ date: new Date(), timeZone });
		return new Intl.DateTimeFormat(
			'en-GB',
			dayKeyOf({ date, timeZone }) === today
				? { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
				: { timeZone, day: 'numeric', month: 'short' }
		).format(date);
	};

	const iconOf = (transaction: TransactionSummary) => {
		const key = categoryById.get(transaction.category_id ?? '')?.icon;
		if (transaction.type !== 'TRANSFER' && key && CATEGORY_ICON[key]) return CATEGORY_ICON[key];
		return TYPE_FALLBACK_ICON[transaction.type];
	};
</script>

<section class="flex min-w-0 flex-col gap-3">
	<div class="flex items-center justify-between">
		<h2 class="flex items-center gap-2 text-xl font-bold">
			<HugeiconsIcon icon={TransactionIcon} size={20} />
			Recent transactions
		</h2>
		<a
			href={resolve('/(app)/transactions')}
			class="font-medium text-muted-foreground hover:text-foreground"
		>
			See all
		</a>
	</div>
	{#if transactions.length === 0}
		<div class="rounded-3xl border border-dashed p-6 text-center">
			<p class="font-semibold">No transactions yet</p>
			<p class="text-sm text-muted-foreground">Your latest activity will show up here</p>
		</div>
	{:else}
		<ul class="divide-y rounded-3xl border bg-card">
			{#each transactions as transaction (transaction.id)}
				<li class="first:*:rounded-t-3xl last:*:rounded-b-3xl">
					<a
						href={resolve('/(app)/transactions/[id]', { id: transaction.id })}
						class="flex items-center gap-3 p-4 hover:bg-muted"
					>
						<div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
							<HugeiconsIcon icon={iconOf(transaction)} size={22} />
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
									{accountName(transaction.account_id)} · {formatWhen(transaction.date)}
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
	{/if}
</section>
