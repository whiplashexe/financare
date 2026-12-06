import { request } from '@/lib/api/client';
import type { TransactionSummary } from '@/lib/api/transactions';

export type MontSummary = {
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

export type Dashboard = {
  total_balance: number;
  month_summary: MontSummary;
  recent_transactions: TransactionSummary[];
  upcoming_reminders: UpcomingReminder[];
  action_needed: ActionNeeded[];
};

export const getDashboard = () => request<Dashboard>('/dashboard');
