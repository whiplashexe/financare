import { request } from './client.js';

export type MonthSummary = {
	month: string;
	income: number;
	outcome: number;
	net: number;
};

export type PlanKind = 'RECURRING' | 'ONE_TIME';

export type Funding = { available: number; shortfall: number; sufficient: boolean };

export type UpcomingReminder = {
	plan_type: PlanKind;
	plan_id: string;
	name: string;
	due: string;
	type: 'INCOME' | 'OUTCOME';
	amount: number;
	funding: Funding | null;
};

export type ActionKind = 'RECURRING_DUE' | 'ACCOUNT_CHANGE_NEEDED' | 'ONE_TIME_MISSED';

export type ActionNeeded = {
	kind: ActionKind;
	plan_type: PlanKind;
	plan_id: string;
	name: string;
	due: string;
};

export type TransactionType = 'INCOME' | 'OUTCOME' | 'TRANSFER';

export type TransactionSummary = {
	id: string;
	type: TransactionType;
	name: string;
	amount: number;
	date: string;
	account_id: string;
	to_account_id: string | null;
	category_id: string | null;
	source: 'MANUAL' | 'AUTO';
	images_count: number;
};

export type Dashboard = {
	total_balance: number;
	month_summary: MonthSummary;
	recent_transactions: TransactionSummary[];
	upcoming_reminders: UpcomingReminder[];
	action_needed: ActionNeeded[];
};

export const getDashboard = () => request<Dashboard>('/dashboard');
