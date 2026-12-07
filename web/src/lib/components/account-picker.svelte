<script lang="ts">
	import { accountSubtitle, ACCOUNT_TYPES } from '#lib/account-types.js';
	import type { Account } from '#lib/api/accounts.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { formatMoney } from '#lib/format.js';

	let {
		value = $bindable(''),
		label,
		accounts,
		hidden,
		error,
		allowClear = false
	}: {
		value?: string;
		label: string;
		accounts: Account[];
		hidden: boolean;
		error?: string;
		allowClear?: boolean;
	} = $props();
</script>

<Field.Field data-invalid={!!error}>
	<Field.Title>{label}</Field.Title>
	<div role="group" aria-label={label} class="grid grid-cols-2 gap-3 sm:grid-cols-3">
		{#each accounts as account (account.id)}
			{@const Icon = ACCOUNT_TYPES[account.type].icon}
			{@const selected = value === account.id}
			<button
				type="button"
				aria-pressed={selected}
				onclick={() => (value = selected && allowClear ? '' : account.id)}
				class={[
					'flex min-w-0 flex-col gap-3 rounded-3xl border p-4 text-left text-foreground transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
					selected ? 'border-primary bg-primary text-primary-foreground!' : 'hover:bg-muted'
				]}
			>
				<span
					class={[
						'flex size-10 items-center justify-center rounded-xl',
						selected ? 'bg-primary-foreground/15' : 'bg-muted'
					]}
				>
					<Icon class="size-5" />
				</span>
				<span class="min-w-0">
					<span class="block truncate font-semibold">{account.name}</span>
					<span class="block truncate text-sm opacity-60">{accountSubtitle(account)}</span>
				</span>
				<span class="truncate font-bold">
					{formatMoney({ amount: account.current_balance, hidden })}
				</span>
			</button>
		{/each}
	</div>
	{#if error}
		<Field.Error>{error}</Field.Error>
	{/if}
</Field.Field>
