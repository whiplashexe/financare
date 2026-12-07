import type { Account, AccountType } from '#lib/api/accounts.js';
import Banknote from '@lucide/svelte/icons/banknote';
import Landmark from '@lucide/svelte/icons/landmark';
import Smartphone from '@lucide/svelte/icons/smartphone';

export const ACCOUNT_TYPES = {
	BANK: { icon: Landmark, label: 'Bank' },
	EWALLET: { icon: Smartphone, label: 'E-wallet' },
	CASH: { icon: Banknote, label: 'Cash' }
} satisfies Record<AccountType, { icon: typeof Landmark; label: string }>;

export const accountSubtitle = (account: Account) => {
	if (account.type !== 'BANK') return ACCOUNT_TYPES[account.type].label;
	const parts = [account.institution, account.last4 ? `•••• ${account.last4}` : null];
	return parts.filter(Boolean).join(' · ') || ACCOUNT_TYPES.BANK.label;
};
