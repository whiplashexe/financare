<script lang="ts">
	import { resolve } from '$app/paths';
	import type { UpcomingReminder } from '#lib/api/dashboard.js';
	import { formatMoney } from '#lib/format.js';
	import { dueLabel } from '#lib/plan-projection.js';
	import { Calendar03Icon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	let { items, today, hidden }: { items: UpcomingReminder[]; today: string; hidden: boolean } =
		$props();
</script>

<section class="flex min-w-0 flex-col gap-3">
	<h2 class="flex items-center gap-2 text-xl font-bold">
		<HugeiconsIcon icon={Calendar03Icon} size={20} />
		Coming up
	</h2>
	<ul class="divide-y rounded-3xl border bg-card">
		{#each items as item (`${item.plan_type}-${item.plan_id}`)}
			<li>
				<a
					href={resolve('/(app)/plans/[kind]/[id]', {
						kind: item.plan_type === 'RECURRING' ? 'recurring' : 'one-time',
						id: item.plan_id
					})}
					class="flex items-center gap-3 px-4 py-3 hover:bg-muted"
				>
					<div class="min-w-0 flex-1">
						<p class="truncate font-semibold">{item.name}</p>
						<p class="truncate text-sm text-muted-foreground">
							{dueLabel({ key: item.due, today })}
						</p>
						{#if item.funding && !item.funding.sufficient}
							<p class="truncate text-xs text-destructive">
								Short by {formatMoney({ amount: item.funding.shortfall, hidden })}
							</p>
						{/if}
					</div>
					<p
						class={[
							'font-bold whitespace-nowrap',
							item.type === 'INCOME' && 'text-emerald-600 dark:text-emerald-400'
						]}
					>
						{item.type === 'INCOME' ? '+' : '-'}{formatMoney({ amount: item.amount, hidden })}
					</p>
				</a>
			</li>
		{/each}
	</ul>
</section>
