<script lang="ts">
	import { page } from '$app/state';
	import { getTransaction, type Transaction } from '#lib/api/transactions.js';
	import TransactionForm from '#lib/components/transactions/transaction-form.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { onMount } from 'svelte';

	let transaction = $state<Transaction | null>(null);
	let failed = $state(false);

	const load = async () => {
		failed = false;
		try {
			transaction = await getTransaction(page.params.id!);
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

{#if transaction}
	<TransactionForm {transaction} />
{:else if failed}
	<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
		<p class="text-muted-foreground">Failed to load the transaction</p>
		<Button variant="outline" size="sm" onclick={load}>Try again</Button>
	</div>
{:else}
	<p class="text-center text-muted-foreground">Loading...</p>
{/if}
