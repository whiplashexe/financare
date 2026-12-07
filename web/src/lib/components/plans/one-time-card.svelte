<script lang="ts">
	import { resolve } from '$app/paths';
	import type { OneTimePlan } from '#lib/api/plans.js';
	import StatusBadge from '#lib/components/plans/status-badge.svelte';
	import { formatMoney } from '#lib/format.js';
	import { dueLabel, formatDayKey } from '#lib/plan-projection.js';

	let { plan, today, hidden }: { plan: OneTimePlan; today: string; hidden: boolean } = $props();

	const LABELS: Record<OneTimePlan['status'], string> = {
		PLANNED: 'Planned',
		DONE: 'Done',
		MISSED: 'Missed',
		CANCELLED: 'Cancelled'
	};

	let open = $derived(plan.status === 'PLANNED' || plan.status === 'MISSED');
</script>

<li>
	<a
		href={resolve('/(app)/plans/[kind]/[id]', { kind: 'one-time', id: plan.id })}
		class="flex flex-col gap-2 rounded-3xl border bg-card p-4 hover:bg-muted"
	>
		<div class="flex items-center justify-between gap-3">
			<div class="flex min-w-0 items-center gap-2">
				<p class="truncate font-semibold">{plan.name}</p>
				<StatusBadge
					label={LABELS[plan.status]}
					tone={plan.status === 'MISSED' ? 'warn' : plan.status === 'DONE' ? 'good' : 'mute'}
				/>
			</div>
			<p class="font-bold whitespace-nowrap">
				{formatMoney({ amount: plan.target_amount, hidden })}
			</p>
		</div>
		<p class="text-sm text-muted-foreground">{formatDayKey(plan.date)}</p>
		{#if open}
			<div class="flex items-center justify-between gap-3 text-sm font-medium">
				<p class="text-muted-foreground">{dueLabel({ key: plan.date, today })}</p>
				{#if plan.funding}
					<p
						class={plan.funding.sufficient
							? 'text-emerald-600 dark:text-emerald-400'
							: 'text-destructive'}
					>
						{plan.funding.sufficient ? 'Funds sufficient' : 'Funds insufficient'}
					</p>
				{/if}
			</div>
		{/if}
	</a>
</li>
