<script lang="ts">
	import type { MonthlyTrend } from '#lib/api/reports.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatMoney } from '#lib/format.js';
	import { formatCompact } from '#lib/period.js';
	import { BarChart } from 'layerchart';

	let {
		data,
		months = $bindable(),
		hidden
	}: { data: MonthlyTrend[]; months: number; hidden: boolean } = $props();

	const config = {
		income: { label: 'Income', color: 'oklch(0.65 0.15 163)' },
		outcome: { label: 'Outcome', color: 'oklch(0.6 0.22 17)' }
	} satisfies Chart.ChartConfig;

	const series = [
		{ key: 'income', label: 'Income', color: config.income.color },
		{ key: 'outcome', label: 'Outcome', color: config.outcome.color }
	];

	const monthLabel = (month: string) =>
		new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(
			new Date(`${month}-01T00:00:00Z`)
		);
</script>

<div class="flex flex-col gap-4 rounded-3xl border bg-card p-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex gap-4">
			{#each series as item (item.key)}
				<span class="flex items-center gap-2 text-sm text-muted-foreground">
					<span class="size-3 rounded-full" style:background-color={item.color}></span>
					{item.label}
				</span>
			{/each}
		</div>
		<div class="flex gap-2">
			{#each [6, 12] as option (option)}
				<Button
					size="sm"
					variant={months === option ? 'default' : 'outline'}
					aria-pressed={months === option}
					onclick={() => (months = option)}
				>
					{option}M
				</Button>
			{/each}
		</div>
	</div>
	<Chart.Container {config} class="aspect-auto h-64 w-full">
		<BarChart
			{data}
			x="month"
			{series}
			seriesLayout="group"
			bandPadding={0.3}
			props={{
				bars: { strokeWidth: 0, radius: 4 },
				xAxis: { format: monthLabel },
				yAxis: { format: (value: number) => (hidden ? '' : formatCompact({ amount: value })) }
			}}
		>
			{#snippet tooltip()}
				<Chart.Tooltip labelFormatter={(value) => monthLabel(String(value))}>
					{#snippet formatter({ value, name })}
						<span class="flex w-full justify-between gap-4">
							<span class="text-muted-foreground">{name}</span>
							<span class="font-medium">{formatMoney({ amount: Number(value), hidden })}</span>
						</span>
					{/snippet}
				</Chart.Tooltip>
			{/snippet}
		</BarChart>
	</Chart.Container>
</div>
