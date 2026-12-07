<script lang="ts">
	import { formatMoney } from '#lib/format.js';
	import { percentChange } from '#lib/period.js';

	let {
		income,
		outcome,
		previousIncome,
		previousOutcome,
		hidden
	}: {
		income: number;
		outcome: number;
		previousIncome: number;
		previousOutcome: number;
		hidden: boolean;
	} = $props();

	const GOOD = 'text-emerald-600 dark:text-emerald-400';
	const BAD = 'text-rose-600 dark:text-rose-400';

	let cards = $derived([
		{ label: 'Income', amount: income, previous: previousIncome, good: 'up', tone: GOOD },
		{ label: 'Outcome', amount: outcome, previous: previousOutcome, good: 'down', tone: BAD },
		{
			label: 'Net',
			amount: income - outcome,
			previous: previousIncome - previousOutcome,
			good: 'up',
			tone: ''
		}
	]);
</script>

<div class="grid grid-cols-2 gap-3 md:grid-cols-3">
	{#each cards as card (card.label)}
		{@const change = percentChange({ current: card.amount, previous: card.previous })}
		<div class="min-w-0 rounded-2xl border bg-card p-4 last:col-span-2 md:last:col-span-1">
			<p class="text-sm text-muted-foreground">{card.label}</p>
			<p class={['truncate text-lg font-bold', card.tone]}>
				{formatMoney({ amount: card.amount, hidden })}
			</p>
			{#if change === null}
				<p class="text-xs text-muted-foreground">No prior data</p>
			{:else if change === 0}
				<p class="text-xs text-muted-foreground">Same as before</p>
			{:else}
				<p class={['text-xs', change > 0 === (card.good === 'up') ? GOOD : BAD]}>
					{change > 0 ? '▲' : '▼'}
					{Math.abs(change)}% vs previous
				</p>
			{/if}
		</div>
	{/each}
</div>
