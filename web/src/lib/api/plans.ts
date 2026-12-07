import { request } from './client.js';

export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type RecurringPlan = {
	id: string;
	type: 'INCOME' | 'OUTCOME';
	amount: number;
	frequency: Frequency;
	interval: number;
	start_date: string;
	end_date: string | null;
	status: 'ACTIVE' | 'PAUSED' | 'ENDED';
	next_due_date: string | null;
};

export type OneTimePlan = {
	id: string;
	date: string;
	target_amount: number;
	status: 'PLANNED' | 'DONE' | 'MISSED' | 'CANCELLED';
};

export const listRecurringPlans = () => request<RecurringPlan[]>('/recurring-plans');

export const listOneTimePlans = () => request<OneTimePlan[]>('/one-time-plans');
