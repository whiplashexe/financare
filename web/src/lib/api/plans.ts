import { request } from './client.js';
import type { TransactionSummary } from './dashboard.js';
import type { TemplateItem } from './templates.js';
import type { CreateTransactionResult, TransactionItemInput } from './transactions.js';

export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type RecurringPlan = {
	id: string;
	name: string;
	type: 'INCOME' | 'OUTCOME';
	amount: number;
	frequency: Frequency;
	interval: number;
	start_date: string;
	end_date: string | null;
	status: 'ACTIVE' | 'PAUSED' | 'ENDED';
	next_due_date: string | null;
	needs_account_change: boolean;
	account_id: string;
	category_id: string | null;
	reminder_offsets: number[];
	auto_record: boolean;
	items: TemplateItem[];
};

export type OneTimePlan = {
	id: string;
	name: string;
	date: string;
	target_amount: number;
	status: 'PLANNED' | 'DONE' | 'MISSED' | 'CANCELLED';
	funding: { available: number; shortfall: number; sufficient: boolean } | null;
	source_account_id: string | null;
	location: string | null;
	note: string | null;
	reminder_offsets: number[];
	items: TemplateItem[];
};

export type RecurringPlanCreate = {
	name: string;
	type: 'INCOME' | 'OUTCOME';
	amount: number;
	account_id: string;
	category_id: string | null;
	frequency: Frequency;
	interval: number;
	start_date: string;
	end_date?: string;
	reminder_offsets: number[];
	auto_record: boolean;
	items: TransactionItemInput[];
};

export type OneTimePlanInput = {
	name: string;
	date: string;
	target_amount: number;
	source_account_id: string | null;
	location: string | null;
	note: string | null;
	reminder_offsets: number[];
	items: TransactionItemInput[];
};

export const createRecurringPlan = (input: RecurringPlanCreate) =>
	request<RecurringPlan>('/recurring-plans', { method: 'POST', body: input });

export const createOneTimePlan = (input: OneTimePlanInput) =>
	request<OneTimePlan>('/one-time-plans', { method: 'POST', body: input });

export const listRecurringPlans = () => request<RecurringPlan[]>('/recurring-plans');

export const listOneTimePlans = () => request<OneTimePlan[]>('/one-time-plans');

export type RecurringPlanDetail = RecurringPlan & {
	transactions: TransactionSummary[];
	occurrences: { due_date: string; outcome: 'CONFIRMED' | 'SKIPPED' | 'AUTO_RECORDED' }[];
};

export type OneTimePlanDetail = OneTimePlan & { transactions: TransactionSummary[] };

export type RecurringPlanInput = Omit<RecurringPlanCreate, 'start_date' | 'end_date'> & {
	end_date: string | null;
};

export type RecordInput = {
	amount: number;
	date: string;
	account_id: string;
	items: TransactionItemInput[];
};

export const getRecurringPlan = (id: string) =>
	request<RecurringPlanDetail>(`/recurring-plans/${id}`);

export const getOneTimePlan = (id: string) => request<OneTimePlanDetail>(`/one-time-plans/${id}`);

export const updateRecurringPlan = (id: string, input: RecurringPlanInput) =>
	request<RecurringPlan>(`/recurring-plans/${id}`, { method: 'PATCH', body: input });

export const updateOneTimePlan = (id: string, input: OneTimePlanInput) =>
	request<OneTimePlan>(`/one-time-plans/${id}`, { method: 'PATCH', body: input });

export const deleteRecurringPlan = (id: string) =>
	request<void>(`/recurring-plans/${id}`, { method: 'DELETE' });

export const deleteOneTimePlan = (id: string) =>
	request<void>(`/one-time-plans/${id}`, { method: 'DELETE' });

export const pauseRecurringPlan = (id: string) =>
	request<RecurringPlan>(`/recurring-plans/${id}/pause`, { method: 'POST', body: {} });

export const resumeRecurringPlan = (id: string) =>
	request<RecurringPlan>(`/recurring-plans/${id}/resume`, { method: 'POST', body: {} });

export const skipOccurrence = (id: string, dueDate: string) =>
	request<unknown>(`/recurring-plans/${id}/occurrences/${dueDate}/skip`, {
		method: 'POST',
		body: {}
	});

export const confirmOccurrence = ({
	id,
	dueDate,
	idempotencyKey,
	input
}: {
	id: string;
	dueDate: string;
	idempotencyKey: string;
	input: RecordInput;
}) =>
	request<CreateTransactionResult>(`/recurring-plans/${id}/occurrences/${dueDate}/confirm`, {
		method: 'POST',
		body: input,
		headers: { 'Idempotency-Key': idempotencyKey }
	});

export const cancelOneTimePlan = (id: string) =>
	request<OneTimePlan>(`/one-time-plans/${id}/cancel`, { method: 'POST', body: {} });

export const completeOneTimePlan = (id: string, input?: RecordInput) =>
	request<Partial<CreateTransactionResult>>(`/one-time-plans/${id}/complete`, {
		method: 'POST',
		body: input ? { create_transaction: true, ...input } : { create_transaction: false }
	});
