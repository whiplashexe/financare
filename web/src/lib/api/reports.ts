import { request } from './client.js';

export type CategoryOutcome = {
	category_id: string | null;
	name: string;
	total: number;
	percent: number;
};

export type MonthlyTrend = { month: string; income: number; outcome: number };

export type AccountFlow = { account_id: string; income: number; outcome: number };

export type Range = { from: string; to: string };

export const getOutcomeByCategory = ({ from, to }: Range) =>
	request<CategoryOutcome[]>(`/reports/outcome-by-category?from=${from}&to=${to}`);

export const getAccountFlow = ({ from, to }: Range) =>
	request<AccountFlow[]>(`/reports/account-flow?from=${from}&to=${to}`);

export const getMonthlyTrend = (months: number) =>
	request<MonthlyTrend[]>(`/reports/monthly-trend?months=${months}`);
