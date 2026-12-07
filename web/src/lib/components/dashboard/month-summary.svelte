<script lang="ts">
	import type { MonthSummary } from '#lib/api/dashboard.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatMoney } from '#lib/format.js';
	import type { Prepare } from '#lib/plan-projection.js';

	let {
		summary,
		hidden,
		prepare
	}: { summary: MonthSummary; hidden: boolean; prepare: Prepare | null } = $props();

	let title = $derived(
		new Intl.DateTimeFormat('en-GB', {
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		}).format(new Date(`${summary.month}-01T00:00:00Z`))
	);
</script>

{#snippet column(label: string, amount: number, tone = '')}
	<div class="min-w-0">
		<p class="truncate text-sm text-muted-foreground">{label}</p>
		<p class={['truncate text-base font-bold', tone]}>{formatMoney({ amount, hidden })}</p>
	</div>
{/snippet}

<Card.Root>
	<Card.Header>
		<Card.Title class="text-xl font-bold">{title}</Card.Title>
	</Card.Header>
	<Card.Content class="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-6">
		<div class="grid grid-cols-2 gap-3">
			{@render column('Income', summary.income, 'text-emerald-600 dark:text-emerald-400')}
			{@render column('Outcome', summary.outcome, 'text-rose-600 dark:text-rose-400')}
		</div>
		{#if prepare && (prepare.thisMonth.count > 0 || prepare.nextMonth.count > 0)}
			<div class="flex flex-col gap-3 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
				<p class="font-semibold">To prepare for plans</p>
				<div class="grid grid-cols-2 gap-3">
					{@render column('This month', prepare.thisMonth.total)}
					{@render column('Next month', prepare.nextMonth.total)}
				</div>
			</div>
		{/if}
	</Card.Content>
</Card.Root>
