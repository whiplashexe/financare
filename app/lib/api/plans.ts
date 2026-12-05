import { request } from '@/lib/api/client';
import type { TemplateItem } from '@/lib/api/templates';
import type {
  CreateTransactionResult,
  TransactionItemInput,
  TransactionSummary,
} from '@/lib/api/transactions';

export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type RecurringStatus = 'ACTIVE' | 'PAUSED' | 'ENDED';
export type OneTimeStatus = 'PLANNED' | 'DONE' | 'MISSED' | 'CANCELLED';

export type RecurringPlan = {
  id: string;
  name: string;
  type: 'INCOME' | 'OUTCOME';
  amount: number;
  account_id: string;
  category_id: string | null;
  frequency: Frequency;
  interval: number;
  start_date: string;
  end_date: string | null;
  reminder_offsets: number[];
  auto_record: boolean;
  status: RecurringStatus;
  next_due_date: string | null;
  needs_account_change: boolean;
  items: TemplateItem[];
};

export type Occurrence = {
  due_date: string;
  outcome: 'CONFIRMED' | 'SKIPPED' | 'AUTO_RECORDED';
  transaction_id: string | null;
  resolved_at: string;
};

export type RecurringPlanDetail = RecurringPlan & {
  transactions: TransactionSummary[];
  occurrences: Occurrence[];
};

export type RecurringPlanInput = {
  name: string;
  type: 'INCOME' | 'OUTCOME';
  amount: number;
  account_id: string;
  category_id: string | null;
  frequency: Frequency;
  interval: number;
  end_date: string | null;
  reminder_offsets: number[];
  auto_record: boolean;
  items: TransactionItemInput[];
};

export type RecurringPlanCreate = RecurringPlanInput & { start_date: string };

export type OneTimePlan = {
  id: string;
  name: string;
  date: string;
  target_amount: number;
  source_account_id: string | null;
  location: string | null;
  note: string | null;
  reminder_offsets: number[];
  status: OneTimeStatus;
  funding: { available: number; shortfall: number; sufficient: boolean } | null;
  items: TemplateItem[];
};

export type OneTimePlanDetail = OneTimePlan & { transactions: TransactionSummary[] };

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

export const listRecurringPlans = () => request<RecurringPlan[]>('/recurring-plans');

export const getRecurringPlan = ({ id }: { id: string }) =>
  request<RecurringPlanDetail>(`/recurring-plans/${id}`);

export const createRecurringPlan = (input: RecurringPlanCreate) =>
  request<RecurringPlan>('/recurring-plans', { method: 'POST', body: input });

export const updateRecurringPlan = ({ id, input }: { id: string; input: RecurringPlanInput }) =>
  request<RecurringPlan>(`/recurring-plans/${id}`, { method: 'PATCH', body: input });

export const deleteRecurringPlan = ({ id }: { id: string }) =>
  request<void>(`/recurring-plans/${id}`, { method: 'DELETE' });

export const pauseRecurringPlan = ({ id }: { id: string }) =>
  request<RecurringPlan>(`/recurring-plans/${id}/pause`, { method: 'POST', body: {} });

export const resumeRecurringPlan = ({ id }: { id: string }) =>
  request<RecurringPlan>(`/recurring-plans/${id}/resume`, { method: 'POST', body: {} });

export type RecordInput = {
  amount: number;
  date: string;
  account_id: string;
  items: TransactionItemInput[];
};

export const confirmOccurrence = ({
  id,
  dueDate,
  idempotencyKey,
  input,
}: {
  id: string;
  dueDate: string;
  idempotencyKey: string;
  input: RecordInput;
}) =>
  request<CreateTransactionResult & { next_due_date: string | null }>(
    `/recurring-plans/${id}/occurrences/${dueDate}/confirm`,
    { method: 'POST', body: input, headers: { 'Idempotency-Key': idempotencyKey } }
  );

export const skipOccurrence = ({ id, dueDate }: { id: string; dueDate: string }) =>
  request<{ next_due_date: string | null }>(`/recurring-plans/${id}/occurrences/${dueDate}/skip`, {
    method: 'POST',
    body: {},
  });

export const listOneTimePlans = () => request<OneTimePlan[]>('/one-time-plans');

export const getOneTimePlan = ({ id }: { id: string }) =>
  request<OneTimePlanDetail>(`/one-time-plans/${id}`);

export const createOneTimePlan = (input: OneTimePlanInput) =>
  request<OneTimePlan>('/one-time-plans', { method: 'POST', body: input });

export const updateOneTimePlan = ({ id, input }: { id: string; input: OneTimePlanInput }) =>
  request<OneTimePlan>(`/one-time-plans/${id}`, { method: 'PATCH', body: input });

export const deleteOneTimePlan = ({ id }: { id: string }) =>
  request<void>(`/one-time-plans/${id}`, { method: 'DELETE' });

export const cancelOneTimePlan = ({ id }: { id: string }) =>
  request<OneTimePlan>(`/one-time-plans/${id}/cancel`, { method: 'POST', body: {} });

export const completeOneTimePlan = ({
  id,
  createTransaction,
  input,
}: {
  id: string;
  createTransaction: boolean;
  input?: RecordInput;
}) =>
  request<{ plan: OneTimePlan } & Partial<CreateTransactionResult>>(
    `/one-time-plans/${id}/complete`,
    {
      method: 'POST',
      body: { create_transaction: createTransaction, ...(createTransaction ? input : {}) },
    }
  );
