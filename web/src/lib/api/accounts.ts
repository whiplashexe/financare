import { request } from './client.js';

export type AccountType = 'BANK' | 'EWALLET' | 'CASH';

export type Account = {
	id: string;
	name: string;
	type: AccountType;
	institution: string | null;
	initial_balance: number;
	current_balance: number;
	last4: string | null;
	include_in_total: boolean;
	status: 'ACTIVE' | 'ARCHIVED';
};

export type AccountList = {
	total_balance: number;
	accounts: Account[];
};

export const listAccounts = () => request<AccountList>('/accounts');
