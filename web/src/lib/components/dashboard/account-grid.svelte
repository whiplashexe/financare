<script lang="ts">
	import type { Account, AccountType } from '#lib/api/accounts.js';
	import { formatMoney } from '#lib/format.js';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Banknote from '@lucide/svelte/icons/banknote';
	import Landmark from '@lucide/svelte/icons/landmark';
	import Smartphone from '@lucide/svelte/icons/smartphone';

	let { accounts, hidden }: { accounts: Account[]; hidden: boolean } = $props();

	let track = $state<HTMLUListElement>();
	let current = $state(0);

	let pages = $derived(Math.ceil(accounts.length / 2));

	const sync = () => {
		if (!track) return;
		const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
		current = atEnd ? pages - 1 : Math.round(track.scrollLeft / track.clientWidth);
	};

	const slideTo = (index: number) => {
		const item = track?.children[index * 2] as HTMLElement | undefined;
		if (!track || !item) return;
		track.scrollTo({ left: item.offsetLeft - track.offsetLeft, behavior: 'smooth' });
	};

	const TYPES = {
		BANK: { icon: Landmark, label: 'Bank' },
		EWALLET: { icon: Smartphone, label: 'E-wallet' },
		CASH: { icon: Banknote, label: 'Cash' }
	} satisfies Record<AccountType, { icon: typeof Landmark; label: string }>;

	const subtitle = (account: Account) => {
		if (account.type !== 'BANK') return TYPES[account.type].label;
		const parts = [account.institution, account.last4 ? `•••• ${account.last4}` : null];
		return parts.filter(Boolean).join(' · ') || TYPES.BANK.label;
	};
</script>

<section class="flex min-w-0 flex-col gap-4">
	<h2 class="text-lg font-semibold lg:sr-only">Accounts</h2>
	{#if accounts.length === 0}
		<p
			class="rounded-3xl border border-dashed p-6 text-center text-muted-foreground lg:flex-1 lg:content-center"
		>
			No account yet
		</p>
	{:else}
		<div class="relative min-w-0 lg:flex-1">
			<ul
				bind:this={track}
				onscroll={sync}
				class="grid gap-3 sm:grid-cols-2 lg:flex lg:h-full lg:snap-x lg:snap-mandatory lg:[scrollbar-width:none] lg:overflow-x-auto"
			>
				{#each accounts as account (account.id)}
					{@const Icon = TYPES[account.type].icon}
					<li
						class={[
							'flex min-w-0 flex-col lg:shrink-0 lg:odd:snap-start gap-4 rounded-3xl bg-primary p-5 text-primary-foreground',
							accounts.length > 1 ? 'lg:w-[calc(50%-0.375rem)]' : 'lg:w-full'
						]}
					>
						<div
							class="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/15"
						>
							<Icon class="size-5" />
						</div>
						<div>
							<p class="truncate font-semibold">{account.name}</p>
							<p class="truncate text-sm text-primary-foreground/60">{subtitle(account)}</p>
						</div>
						<p class="truncate text-lg font-bold">
							{formatMoney({ amount: account.current_balance, hidden })}
						</p>
					</li>
				{/each}
			</ul>
			{#if pages > 1}
				<div
					class="absolute top-5 right-5 hidden items-center gap-2 text-primary-foreground lg:flex"
				>
					<span class="text-sm text-primary-foreground/60">{current + 1} / {pages}</span>
					<button
						type="button"
						class="flex size-8 items-center justify-center rounded-full bg-primary-foreground/15 hover:bg-primary-foreground/25 disabled:opacity-40"
						disabled={current === 0}
						onclick={() => slideTo(current - 1)}
						aria-label="Previous accounts"
					>
						<ChevronLeft class="size-4" />
					</button>
					<button
						type="button"
						class="flex size-8 items-center justify-center rounded-full bg-primary-foreground/15 hover:bg-primary-foreground/25 disabled:opacity-40"
						disabled={current >= pages - 1}
						onclick={() => slideTo(current + 1)}
						aria-label="Next accounts"
					>
						<ChevronRight class="size-4" />
					</button>
				</div>
			{/if}
		</div>
	{/if}
</section>
