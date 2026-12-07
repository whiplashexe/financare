<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionKind, ActionNeeded } from '#lib/api/dashboard.js';
	import { dueLabel } from '#lib/plan-projection.js';
	import { Alert02Icon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	let { items, today }: { items: ActionNeeded[]; today: string } = $props();

	const HINTS: Record<ActionKind, (due: string) => string> = {
		RECURRING_DUE: (due) => dueLabel({ key: due, today }),
		ACCOUNT_CHANGE_NEEDED: () => 'Its account was archived, choose another',
		ONE_TIME_MISSED: () => 'Missed, reschedule or cancel it'
	};
</script>

<section class="flex min-w-0 flex-col gap-3">
	<h2 class="flex items-center gap-2 text-xl font-bold">
		<HugeiconsIcon icon={Alert02Icon} size={20} class="text-destructive" />
		Needs your attention
	</h2>
	<ul class="divide-y rounded-3xl border border-destructive/40 bg-card">
		{#each items as item (`${item.kind}-${item.plan_id}`)}
			<li>
				<a
					href={resolve('/(app)/plans/[kind]/[id]', {
						kind: item.plan_type === 'RECURRING' ? 'recurring' : 'one-time',
						id: item.plan_id
					})}
					class="block px-4 py-3 hover:bg-muted"
				>
					<p class="truncate font-semibold">{item.name}</p>
					<p class="truncate text-sm text-muted-foreground">{HINTS[item.kind](item.due)}</p>
				</a>
			</li>
		{/each}
	</ul>
</section>
