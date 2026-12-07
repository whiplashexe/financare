<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { formatMoney, toDigits, withDots } from '#lib/format.js';
	import type { FieldErrors } from '#lib/forms.js';
	import { emptyItem, itemsTotal, rateLine, type ItemValues } from '#lib/transaction-items.js';
	import Plus from '@lucide/svelte/icons/plus';
	import X from '@lucide/svelte/icons/x';

	let {
		items = $bindable([]),
		totals,
		errors
	}: { items?: ItemValues[]; totals: string[]; errors: FieldErrors } = $props();

	let lineCount = $derived(items.filter((item) => item.kind === 'ITEM').length);
	let total = $derived(itemsTotal({ items: totals.map((price) => ({ total_price: price })) }));
	let full = $derived(items.length >= 100);

	const add = (item: ItemValues) => items.push(item);
	const remove = (index: number) => items.splice(index, 1);

	const rowErrors = (index: number) =>
		Object.entries(errors)
			.filter(([key]) => key.startsWith(`items.${index}.`))
			.map(([, message]) => message);

	const invalid = (index: number, field: string) => !!errors[`items.${index}.${field}`];
</script>

<Field.Field>
	<div class="flex items-center justify-between gap-2">
		<Field.Title>Items (optional)</Field.Title>
		{#if items.length}
			<p class="text-sm text-muted-foreground">
				{lineCount}
				{lineCount === 1 ? 'item' : 'items'} · {formatMoney({ amount: total })}
			</p>
		{/if}
	</div>

	{#each items as item, index (item)}
		<div
			class={[
				'flex flex-col gap-2 rounded-3xl border p-3',
				item.kind !== 'ITEM' && 'border-dashed'
			]}
		>
			<div class="flex items-center gap-2">
				{#if item.kind !== 'ITEM'}
					<span class="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
						{item.kind === 'TAX' ? 'Tax' : 'Service'}
					</span>
				{/if}
				<Input
					class="min-w-0 flex-1"
					placeholder={item.kind === 'ITEM' ? 'Item name' : 'Name, e.g. PPN'}
					maxlength={150}
					aria-label="Line name"
					aria-invalid={invalid(index, 'name')}
					bind:value={item.name}
				/>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onclick={() => remove(index)}
					aria-label={`Remove line ${index + 1}`}
				>
					<X />
				</Button>
			</div>

			{#if item.kind === 'ITEM'}
				<div class="flex gap-2">
					<Input
						class="w-16 text-center"
						inputmode="decimal"
						placeholder="Qty"
						aria-label="Quantity"
						aria-invalid={invalid(index, 'quantity')}
						bind:value={item.quantity}
					/>
					<Input
						class="w-20"
						placeholder="Unit"
						maxlength={20}
						autocapitalize="none"
						aria-label="Unit"
						aria-invalid={invalid(index, 'unit')}
						bind:value={item.unit}
					/>
					<Input
						class="min-w-0 flex-1"
						inputmode="numeric"
						placeholder="Price / unit"
						aria-label="Price per unit"
						aria-invalid={invalid(index, 'unit_price')}
						bind:value={
							() => withDots(item.unit_price), (text) => (item.unit_price = toDigits(text))
						}
					/>
				</div>
				{#if totals[index]}
					<div class="flex items-center justify-between px-1">
						<p class="text-sm text-muted-foreground">
							{item.quantity || '0'} × {formatMoney({ amount: Number(item.unit_price || 0) })}
						</p>
						<p class="font-semibold">{formatMoney({ amount: Number(totals[index]) })}</p>
					</div>
				{/if}
			{:else}
				<div class="flex items-center gap-2">
					<Input
						class="w-20 text-right"
						inputmode="decimal"
						aria-label="Rate in percent"
						aria-invalid={invalid(index, 'rate')}
						bind:value={item.rate}
					/>
					<span class="text-muted-foreground">%</span>
					<p class="flex-1 text-right font-semibold">
						{formatMoney({ amount: Number(totals[index] || 0) })}
					</p>
				</div>
			{/if}

			{#each rowErrors(index) as message}
				<Field.Error>{message}</Field.Error>
			{/each}
		</div>
	{/each}

	{#if errors.items}
		<Field.Error>{errors.items}</Field.Error>
	{/if}

	<div class="flex flex-wrap gap-2">
		<Button
			type="button"
			variant="outline"
			size="sm"
			disabled={full}
			onclick={() => add(emptyItem())}
		>
			<Plus />
			Add item
		</Button>
		{#if lineCount > 0}
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={full}
				onclick={() => add(rateLine({ kind: 'TAX' }))}
			>
				<Plus />
				Tax
			</Button>
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={full}
				onclick={() => add(rateLine({ kind: 'SERVICE' }))}
			>
				<Plus />
				Service
			</Button>
		{/if}
	</div>
</Field.Field>
