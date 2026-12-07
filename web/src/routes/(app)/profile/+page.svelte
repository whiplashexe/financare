<script lang="ts">
	import { resolve } from '$app/paths';
	import { ACCOUNT_TYPES } from '#lib/account-types.js';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { auth } from '#lib/auth.svelte.js';
	import MenuGroup from '#lib/components/profile/menu-group.svelte';
	import MenuRow from '#lib/components/profile/menu-row.svelte';
	import ToggleSwitch from '#lib/components/toggle-switch.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatMoney } from '#lib/format.js';
	import Bell from '@lucide/svelte/icons/bell';
	import Eye from '@lucide/svelte/icons/eye';
	import Info from '@lucide/svelte/icons/info';
	import LockKeyhole from '@lucide/svelte/icons/lock-keyhole';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Moon from '@lucide/svelte/icons/moon';
	import Palette from '@lucide/svelte/icons/palette';
	import Plus from '@lucide/svelte/icons/plus';
	import Sun from '@lucide/svelte/icons/sun';
	import Tag from '@lucide/svelte/icons/tag';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import UserRound from '@lucide/svelte/icons/user-round';
	import WalletCards from '@lucide/svelte/icons/wallet-cards';
	import { resetMode, setMode, userPrefersMode } from 'mode-watcher';
	import { version } from '../../../../package.json';
	import { onMount } from 'svelte';

	const appearances = [
		{ value: 'light', label: 'Light', icon: Sun },
		{ value: 'dark', label: 'Dark', icon: Moon },
		{ value: 'system', label: 'System', icon: Monitor }
	] as const;

	let saving = $state(false);
	let confirming = $state(false);
	let signingOut = $state(false);
	let error = $state<string | null>(null);
	let accounts = $state<Account[]>([]);

	onMount(async () => {
		try {
			accounts = (await listAccounts()).accounts;
		} catch {
			error = 'Failed to load your accounts';
		}
	});

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let initials = $derived(
		(auth.user?.name ?? '')
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => word.charAt(0).toUpperCase())
			.join('')
	);

	let reminders = $derived(
		`${auth.user?.notification_preferences.send_time ?? '08:00'} · ${auth.user?.notification_preferences.push ? 'Push' : 'Email'}`
	);

	const toggleHidden = async (hide: boolean) => {
		saving = true;
		error = null;
		try {
			await auth.setHideBalance(hide);
		} catch {
			error = 'Could not update balance visibility';
		} finally {
			saving = false;
		}
	};

	const signOutAll = async () => {
		signingOut = true;
		error = null;
		try {
			await auth.signOutAll();
		} catch {
			error = 'Could not sign out of all devices';
		} finally {
			signingOut = false;
		}
	};
</script>

<svelte:head>
	<title>Profile · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<h1 class="text-xl font-bold">Profile</h1>

	<div class="flex items-center gap-4 rounded-3xl border border-border bg-card p-5">
		<div
			class="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
		>
			{initials}
		</div>
		<div class="flex min-w-0 flex-col">
			<p class="truncate text-lg font-bold">{auth.user?.name}</p>
			<p class="truncate text-muted-foreground">{auth.user?.email}</p>
			<p class="truncate text-xs text-muted-foreground">{auth.user?.timezone}</p>
		</div>
	</div>

	{#if error}
		<p role="alert" class="text-sm text-destructive">{error}</p>
	{/if}

	<MenuGroup title="Account">
		<MenuRow
			icon={UserRound}
			label="Edit profile"
			value={auth.user?.name}
			href={resolve('/(app)/profile/edit')}
		/>
	</MenuGroup>

	<MenuGroup title="Accounts">
		{#each accounts as account (account.id)}
			<MenuRow
				icon={ACCOUNT_TYPES[account.type].icon}
				label={account.name}
				value={formatMoney({ amount: account.current_balance, hidden })}
				href={resolve('/(app)/profile/accounts')}
			/>
		{/each}
		<MenuRow icon={Plus} label="Add new account" href={resolve('/(app)/profile/accounts/new')} />
		{#if accounts.length > 0}
			<MenuRow
				icon={WalletCards}
				label="Manage accounts"
				href={resolve('/(app)/profile/accounts')}
			/>
		{/if}
	</MenuGroup>

	<MenuGroup title="Preferences">
		<div class="flex items-center gap-3 px-4 py-4">
			<Eye class="text-muted-foreground" />
			<span id="hide-balance" class="flex-1 font-medium">Hide balance</span>
			<ToggleSwitch
				checked={hidden}
				labelledby="hide-balance"
				disabled={saving}
				onchange={toggleHidden}
			/>
		</div>
		<div class="flex flex-col gap-3 px-4 py-4">
			<div class="flex items-center gap-3">
				<Palette class="text-muted-foreground" />
				<span class="font-medium">Appearance</span>
			</div>
			<div class="grid grid-cols-3 gap-2">
				{#each appearances as option (option.value)}
					<Button
						variant={userPrefersMode.current === option.value ? 'default' : 'outline'}
						aria-pressed={userPrefersMode.current === option.value}
						onclick={() => (option.value === 'system' ? resetMode() : setMode(option.value))}
					>
						<option.icon />
						{option.label}
					</Button>
				{/each}
			</div>
		</div>
	</MenuGroup>

	<MenuGroup title="Notifications">
		<MenuRow
			icon={Bell}
			label="Reminders"
			value={reminders}
			href={resolve('/(app)/profile/notifications')}
		/>
	</MenuGroup>

	<MenuGroup title="Security">
		<MenuRow icon={LockKeyhole} label="Change password" href={resolve('/(app)/profile/password')} />
		<MenuRow
			icon={LogOut}
			label="Sign out of all devices"
			onclick={() => (confirming = true)}
			destructive
		/>
		{#if confirming}
			<div class="flex flex-col gap-3 px-4 py-4">
				<p class="text-sm">Every device, including this one, will be signed out.</p>
				<div class="flex gap-2">
					<Button variant="outline" disabled={signingOut} onclick={() => (confirming = false)}>
						Cancel
					</Button>
					<Button variant="destructive" disabled={signingOut} onclick={signOutAll}>
						{signingOut ? 'Signing out...' : 'Sign out all'}
					</Button>
				</div>
			</div>
		{/if}
	</MenuGroup>

	<MenuGroup title="Data">
		<MenuRow icon={Tag} label="Categories" href={resolve('/(app)/profile/categories')} />
		<MenuRow icon={Trash2} label="Trash" href={resolve('/(app)/profile/trash')} />
	</MenuGroup>

	<MenuGroup title="About">
		<MenuRow icon={Info} label="Version" value={version} />
	</MenuGroup>

	<Button variant="outline" onclick={() => auth.signOut()}>
		<LogOut />
		Sign out
	</Button>
</div>
