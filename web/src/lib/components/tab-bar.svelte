<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Activity, Calendar, Home, Profile, TransactionIcon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	const TABS = [
		{ route: '/(app)', href: resolve('/(app)'), label: 'Homepage', icon: Home },
		{
			route: '/(app)/transactions',
			href: resolve('/(app)/transactions'),
			label: 'Transactions',
			icon: TransactionIcon
		},
		{ route: '/(app)/plans', href: resolve('/(app)/plans'), label: 'Plans', icon: Calendar },
		{ route: '/(app)/reports', href: resolve('/(app)/reports'), label: 'Reports', icon: Activity },
		{ route: '/(app)/profile', href: resolve('/(app)/profile'), label: 'Profile', icon: Profile }
	];
</script>

<nav
	aria-label="Main"
	class="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-1/2 z-50 flex max-w-[94%] -translate-x-1/2 items-center rounded-[40px] bg-primary px-2 py-3"
>
	{#each TABS as tab (tab.route)}
		{@const active = page.route.id === tab.route}
		<a
			href={tab.href}
			aria-label={tab.label}
			aria-current={active ? 'page' : undefined}
			class={[
				'flex h-9 items-center justify-center rounded-[30px] px-3 transition-colors duration-200',
				active
					? 'bg-primary-foreground text-primary'
					: 'text-primary-foreground hover:bg-primary-foreground/15'
			]}
		>
			<HugeiconsIcon icon={tab.icon} size={18} />
			{#if active}
				<span class="ml-2 text-[13px] font-medium whitespace-nowrap">{tab.label}</span>
			{/if}
		</a>
	{/each}
</nav>
