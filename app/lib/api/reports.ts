import { request } from '@/lib/api/client';

export type CategoryOutcome = {
  category_id: string | null;
  name: string;
  total: number;
  percent: number;
};

export type MonthlyTrend = {
  month: string;
  income: number;
  outcome: number;
};

export type AccountFlow = {
  account_id: string;
  name: string;
  income: number;
  outcome: number;
  transfer_in: number;
  transfer_out: number;
};

export type Range = { from: string; to: string };

const query = ({ from, to }: Range) => `?from=${from}&to=${to}`;

export const getOutcomeByCategory = ({ range }: { range: Range }) =>
  request<CategoryOutcome[]>(`/reports/outcome-by-category${query(range)}`);

export const getAccountFlow = ({ range }: { range: Range }) =>
  request<AccountFlow[]>(`/reports/account-flow${query(range)}`);

export const getMonthlyTrend = ({ months }: { months: number }) =>
  request<MonthlyTrend[]>(`/reports/monthly-trend?months=${months}`);
