<script lang="ts">
	import { page } from '$app/state';
	import {
		getOneTimePlan,
		getRecurringPlan,
		type OneTimePlan,
		type RecurringPlan
	} from '#lib/api/plans.js';
	import PlanForm from '#lib/components/plans/plan-form.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { onMount } from 'svelte';

	let recurringPlan = $state<RecurringPlan>();
	let oneTimePlan = $state<OneTimePlan>();
	let failed = $state(false);

	const load = async () => {
		failed = false;
		try {
			if (page.params.kind === 'one-time') oneTimePlan = await getOneTimePlan(page.params.id!);
			else recurringPlan = await getRecurringPlan(page.params.id!);
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

{#if recurringPlan || oneTimePlan}
	<PlanForm {recurringPlan} {oneTimePlan} />
{:else if failed}
	<div class="flex flex-col items-center gap-3 rounded-3xl border p-6">
		<p class="text-muted-foreground">Failed to load the plan</p>
		<Button variant="outline" size="sm" onclick={load}>Try again</Button>
	</div>
{:else}
	<p class="text-center text-muted-foreground">Loading...</p>
{/if}
