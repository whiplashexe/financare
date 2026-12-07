<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import type { TransactionType } from '#lib/api/dashboard.js';
	import { ApiError } from '#lib/api/error.js';
	import { createTemplateFromTransaction, type TemplateItem } from '#lib/api/templates.js';
	import { deleteTransaction, getTransaction, type Transaction } from '#lib/api/transactions.js';
	import { auth } from '#lib/auth.svelte.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import SaveTemplate from '#lib/components/save-template.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatMoney } from '#lib/format.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { onMount } from 'svelte';

	const TYPE_LABEL: Record<TransactionType, string> = {
		OUTCOME: 'Outcome',
		INCOME: 'Income',
		TRANSFER: 'Transfer'
	};
	const TONES: Record<TransactionType, string> = {
		INCOME: 'text-emerald-600 dark:text-emerald-400',
		OUTCOME: 'text-foreground',
		TRANSFER: 'text-muted-foreground'
	};
	const SIGNS: Record<TransactionType, string> = { INCOME: '+', OUTCOME: '-', TRANSFER: '' };

	let transaction = $state<Transaction | null>(null);
	let accounts = $state<Account[]>([]);
	let categories = $state<Category[]>([]);
	let loadError = $state<string | null>(null);
	let deleteError = $state<string | null>(null);
	let deleting = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let category = $derived(categories.find((item) => item.id === transaction?.category_id));

	const accountName = (id: string | null) =>
		id ? (accounts.find((account) => account.id === id)?.name ?? 'Archived') : '-';

	let icon = $derived.by(() => {
		if (!transaction) return TYPE_FALLBACK_ICON.OUTCOME;
		const key = category?.icon;
		if (transaction.type !== 'TRANSFER' && key && CATEGORY_ICON[key]) return CATEGORY_ICON[key];
		return TYPE_FALLBACK_ICON[transaction.type];
	});

	let rows = $derived.by(() => {
		if (!transaction) return [];
		const date = new Intl.DateTimeFormat('en-GB', {
			timeZone: auth.user?.timezone,
			weekday: 'short',
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		}).format(new Date(transaction.date));
		const result = [{ label: 'Date', value: date }];
		if (transaction.type === 'TRANSFER') {
			result.push({ label: 'From', value: accountName(transaction.account_id) });
			result.push({ label: 'To', value: accountName(transaction.to_account_id) });
			if (transaction.admin_fee) {
				result.push({
					label: 'Admin fee',
					value: formatMoney({ amount: transaction.admin_fee, hidden })
				});
			}
		} else {
			result.push({ label: 'Account', value: accountName(transaction.account_id) });
			result.push({ label: 'Category', value: category?.name ?? 'None' });
		}
		if (transaction.location) result.push({ label: 'Location', value: transaction.location });
		if (transaction.source === 'AUTO') {
			result.push({ label: 'Recorded', value: 'Automatically by a plan' });
		}
		return result;
	});

	const itemDetail = (item: TemplateItem) => {
		if (item.kind !== 'ITEM') return `${item.kind === 'TAX' ? 'Tax' : 'Service'} ${item.rate}%`;
		const price = Math.round(item.total_price / (item.quantity || 1));
		return `${item.quantity}${item.unit ? ` ${item.unit}` : ''} × ${formatMoney({ amount: price, hidden })}`;
	};

	const load = async () => {
		loadError = null;
		try {
			transaction = await getTransaction(page.params.id!);
		} catch (error) {
			loadError =
				error instanceof ApiError && error.status === 404
					? 'This transaction no longer exists'
					: 'Failed to load the transaction';
		}
	};

	const remove = async () => {
		if (!transaction) return;
		const message = `Move "${transaction.name}" to the trash? The balance is restored, and you can bring it back within 30 days.`;
		if (!confirm(message)) return;
		deleting = true;
		deleteError = null;
		try {
			await deleteTransaction(transaction.id);
			await goto(resolve('/(app)/transactions'), { replaceState: true });
		} catch (error) {
			deleteError = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			deleting = false;
		}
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
	<title>Transaction · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-5">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/transactions')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">Transaction</h1>
	</div>

	{#if loadError}
		<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
			<p class="text-muted-foreground">{loadError}</p>
			<Button variant="outline" size="sm" onclick={load}>Try again</Button>
		</div>
	{:else if !transaction}
		<p class="text-center text-muted-foreground">Loading...</p>
	{:else}
		<div class="flex flex-col items-center gap-3">
			<div class="flex size-16 items-center justify-center rounded-2xl bg-muted">
				<HugeiconsIcon {icon} size={30} />
			</div>
			<p class="text-center text-lg font-semibold">{transaction.name}</p>
			<span class="rounded-full bg-muted px-3 py-0.5 text-xs font-medium">
				{TYPE_LABEL[transaction.type]}
			</span>
			<p class={['text-4xl font-bold', TONES[transaction.type]]}>
				{SIGNS[transaction.type]}{formatMoney({ amount: transaction.amount, hidden })}
			</p>
		</div>

		<dl class="divide-y rounded-3xl border bg-card px-4">
			{#each rows as row (row.label)}
				<div class="flex items-start justify-between gap-4 py-3">
					<dt class="text-muted-foreground">{row.label}</dt>
					<dd class="text-right font-medium">{row.value}</dd>
				</div>
			{/each}
		</dl>

		{#if transaction.note}
			<div class="flex flex-col gap-2 rounded-3xl border bg-card p-4">
				<h2 class="font-semibold">Note</h2>
				<p class="whitespace-pre-wrap">{transaction.note}</p>
			</div>
		{/if}

		{#if transaction.tags.length}
			<ul class="flex flex-wrap gap-2">
				{#each transaction.tags as tag (tag)}
					<li class="rounded-full bg-muted px-3 py-1 text-sm">{tag}</li>
				{/each}
			</ul>
		{/if}

		{#if transaction.items.length}
			<div class="rounded-3xl border bg-card px-4 py-2">
				<div class="flex items-center justify-between py-2">
					<h2 class="font-semibold">Items</h2>
					<p class="text-sm text-muted-foreground">
						Total {formatMoney({ amount: transaction.items_total, hidden })}
					</p>
				</div>
				<ul class="divide-y">
					{#each transaction.items as item, index (index)}
						<li class="flex items-center justify-between gap-3 py-2">
							<div class="min-w-0">
								<p>{item.name}</p>
								<p class="text-sm text-muted-foreground">{itemDetail(item)}</p>
							</div>
							<p class="font-semibold whitespace-nowrap">
								{formatMoney({ amount: item.total_price, hidden })}
							</p>
						</li>
					{/each}
				</ul>
				{#if transaction.items_total !== transaction.amount}
					<p class="py-2 text-xs text-muted-foreground">
						The amount differs from the items total by
						{formatMoney({
							amount: Math.abs(transaction.amount - transaction.items_total),
							hidden
						})}
					</p>
				{/if}
			</div>
		{/if}

		{#if transaction.images.length}
			<div class="flex flex-col gap-2">
				<h2 class="font-semibold">Receipt photos</h2>
				<ul class="grid grid-cols-3 gap-3">
					{#each transaction.images as image, index (image.id)}
						<li>
							<a href={image.url} target="_blank" rel="external noreferrer">
								<img
									src={image.url}
									alt={`Receipt ${index + 1}`}
									class="aspect-square w-full rounded-2xl border object-cover"
								/>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if transaction.parent_transaction_id}
			<p class="text-center text-sm text-muted-foreground">
				This is the admin fee of a transfer. Edit or delete the transfer to change it.
			</p>
		{:else}
			<div class="flex flex-col gap-2">
				<Button href={resolve('/(app)/transactions/[id]/edit', { id: transaction.id })}>
					<Pencil />
					Edit
				</Button>
				<SaveTemplate
					onsave={async (name) => {
						await createTemplateFromTransaction({
							name,
							sourceTransactionId: transaction!.id
						});
					}}
				/>
				<Button variant="outline" class="text-destructive" disabled={deleting} onclick={remove}>
					<Trash />
					Delete
				</Button>
				{#if deleteError}
					<p class="text-center text-sm text-destructive">{deleteError}</p>
				{/if}
			</div>
		{/if}
	{/if}
</div>
