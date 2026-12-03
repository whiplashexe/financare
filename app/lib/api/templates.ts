import { request } from '@/lib/api/client';
import type {
  CreateTransactionResult,
  TransactionItemInput,
  TransactionType,
} from '@/lib/api/transactions';

export type TemplateItem = {
  name: string;
  quantity: number;
  unit: string | null;
  total_price: number;
  kind: 'ITEM' | 'TAX' | 'SERVICE';
  rate: number | null;
};

export type TemplateMissingField = 'amount' | 'account_id' | 'to_account_id';

export type Template = {
  id: string;
  name: string;
  type: TransactionType;
  transaction_name: string;
  amount: number | null;
  account_id: string | null;
  to_account_id: string | null;
  category_id: string | null;
  location: string | null;
  note: string | null;
  tags: string[];
  items: TemplateItem[];
  use_count: number;
  last_used_at: string | null;
  missing: TemplateMissingField[];
};

export type TemplateInput = {
  name: string;
  type: TransactionType;
  transaction_name: string;
  amount: number | null;
  account_id: string | null;
  to_account_id: string | null;
  category_id: string | null;
  location: string | null;
  note: string | null;
  items: TransactionItemInput[];
};

export const listTemplates = () => request<Template[]>('/templates');

export const getTemplate = ({ id }: { id: string }) => request<Template>(`/templates/${id}`);

export const createTemplate = (input: TemplateInput) =>
  request<Template>('/templates', { method: 'POST', body: input });

export const createTemplateFromTransaction = ({
  name,
  sourceTransactionId,
}: {
  name: string;
  sourceTransactionId: string;
}) =>
  request<Template>('/templates', {
    method: 'POST',
    body: { name, source_transaction_id: sourceTransactionId },
  });

export const updateTemplate = ({ id, input }: { id: string; input: TemplateInput }) =>
  request<Template>(`/templates/${id}`, { method: 'PATCH', body: input });

export const deleteTemplate = ({ id }: { id: string }) =>
  request<void>(`/templates/${id}`, { method: 'DELETE' });

export const recordTemplate = ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
  request<CreateTransactionResult>(`/templates/${id}/record`, {
    method: 'POST',
    body: {},
    headers: { 'Idempotency-Key': idempotencyKey },
  });
