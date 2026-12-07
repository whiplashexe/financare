<script lang="ts">
	import { resolve } from '$app/paths';
	import type { RecurringPlan } from '#lib/api/plans.js';
	import StatusBadge from '#lib/components/plans/status-badge.svelte';
	import { formatMoney } from '#lib/format.js';
	import { dueLabel, formatDayKey, repeatLabel } from '#lib/plan-projection.js';

	let { plan, today, hidden }: { plan: RecurringPlan; today: string; hidden: boolean } = $props();

	let due = $derived(plan.next_due_date);
</script>

<li>
	<a
		href={resolve('/(app)/plans/[kind]/[id]', { kind: 'recurring', id: plan.id })}
		class="flex flex-col gap-2 rounded-3xl border bg-card p-4 hover:bg-muted"
	>
		<div class="flex items-center justify-between gap-3">
			<div class="flex min-w-0 items-center gap-2">
				<p class="truncate font-semibold">{plan.name}</p>
				{#if plan.status !== 'ACTIVE'}
					<StatusBadge label={plan.status === 'PAUSED' ? 'Paused' : 'Ended'} />
				{/if}
				{#if plan.needs_account_change}
					<StatusBadge label="Change account" tone="warn" />
				{/if}
			</div>
			<p
				class={[
					'font-bold whitespace-nowrap',
					plan.type === 'INCOME' && 'text-emerald-600 dark:text-emerald-400'
				]}
			>
				{plan.type === 'INCOME' ? '+' : '-'}{formatMoney({ amount: plan.amount, hidden })}
			</p>
		</div>
		<p class="text-sm text-muted-foreground">
			{repeatLabel(plan)}{due ? ` · ${formatDayKey(due)}` : ''}
		</p>
		{#if due && plan.status === 'ACTIVE'}
			<p
				class={['text-sm font-medium', due < today ? 'text-destructive' : 'text-muted-foreground']}
			>
				{dueLabel({ key: due, today })}
			</p>
		{/if}
	</a>
</li>
