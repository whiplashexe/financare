<script lang="ts">
	import type { CategoryOutcome } from '#lib/api/reports.js';
	import { formatMoney } from '#lib/format.js';
	import { PieChart } from 'layerchart';

	let { items, total, hidden }: { items: CategoryOutcome[]; total: number; hidden: boolean } =
		$props();

	const COLORS = [
		'oklch(0.65 0.2 35)',
		'oklch(0.62 0.11 185)',
		'oklch(0.42 0.07 220)',
		'oklch(0.8 0.15 85)',
		'oklch(0.75 0.17 60)',
		'oklch(0.55 0.17 295)'
	];
	const OTHERS = 'oklch(0.65 0 0)';

	let slices = $derived.by(() => {
		const head = items.slice(0, COLORS.length).map((item, index) => ({
			key: item.category_id ?? 'uncategorized',
			name: item.name,
			total: item.total,
			percent: item.percent,
			color: COLORS[index]
		}));
		const rest = items.slice(COLORS.length);
		if (!rest.length) return head;
		return [
			...head,
			{
				key: 'others',
				name: 'Others',
				total: rest.reduce((sum, item) => sum + item.total, 0),
				percent: Math.round(rest.reduce((sum, item) => sum + item.percent, 0) * 10) / 10,
				color: OTHERS
			}
		];
	});
</script>

{#if slices.length === 0}
	<p class="rounded-3xl border bg-card p-6 text-center text-muted-foreground">
		No outcome in this period
	</p>
{:else}
	<div class="flex flex-col items-center gap-5 rounded-3xl border bg-card p-5 md:flex-row">
		<div class="relative size-52 shrink-0">
			<PieChart
				data={slices}
				key="key"
				label="name"
				value="total"
				c="key"
				cDomain={slices.map((slice) => slice.key)}
				cRange={slices.map((slice) => slice.color)}
				innerRadius={-34}
				tooltipContext={false}
			/>
			<div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
				<p class="text-xs text-muted-foreground">Outcome</p>
				<p class="text-sm font-bold">{formatMoney({ amount: total, hidden })}</p>
			</div>
		</div>
		<ul class="flex w-full min-w-0 flex-col gap-3">
			{#each slices as slice (slice.key)}
				<li class="flex items-center gap-3">
					<span class="size-3 shrink-0 rounded-full" style:background-color={slice.color}></span>
					<span class="min-w-0 flex-1 truncate">{slice.name}</span>
					<span class="text-sm text-muted-foreground">{slice.percent}%</span>
					<span class="font-semibold whitespace-nowrap">
						{formatMoney({ amount: slice.total, hidden })}
					</span>
				</li>
			{/each}
		</ul>
	</div>
{/if}
