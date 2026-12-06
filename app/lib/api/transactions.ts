import { request } from '@/lib/api/client';
import type { UploadedImage } from '@/lib/api/uploads';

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
  parent_transaction_id: string | null;
  tags: string[];
  source: 'MANUAL' | 'AUTO';
  images_count: number;
  items_count: number;
  thumbnail_url: string | null;
};

export type TransactionItemInput = {
  name: string;
  quantity: number;
  unit?: string;
  total_price: number;
  kind?: 'ITEM' | 'TAX' | 'SERVICE';
  rate?: number;
};

export type TransactionInput = {
  type: TransactionType;
  name: string;
  amount: number;
  date: string;
  account_id: string;
  to_account_id?: string;
  admin_fee?: number;
  category_id?: string;
  location?: string;
  note?: string;
  items?: TransactionItemInput[];
  tags?: string[];
  template_id?: string;
  images?: UploadedImage[];
};

export type TransactionItem = {
  name: string;
  quantity: number;
  unit: string | null;
  total_price: number;
  kind: 'ITEM' | 'TAX' | 'SERVICE';
  rate: number | null;
};

export type TransactionImage = { id: string; url: string };

export type Transaction = {
  id: string;
  type: TransactionType;
  name: string;
  amount: number;
  date: string;
  account_id: string;
  to_account_id: string | null;
  admin_fee: number | null;
  category_id: string | null;
  parent_transaction_id: string | null;
  plan_id: string | null;
  location: string | null;
  note: string | null;
  tags: string[];
  source: 'MANUAL' | 'AUTO';
  items: TransactionItem[];
  items_total: number;
  images: TransactionImage[];
};

export type TransactionUpdate = {
  type: TransactionType;
  name: string;
  amount: number;
  date: string;
  account_id: string;
  to_account_id: string | null;
  admin_fee?: number;
  category_id: string | null;
  location: string | null;
  note: string | null;
  tags: string[];
  items: TransactionItemInput[];
};

export type TransactionWarning = {
  code: 'NEGATIVE_BALANCE';
  account_id: string;
  balance_after: number;
};

export type CreateTransactionResult = {
  transaction: { id: string };
  account_balance_after?: number;
  balances_after?: Record<string, number>;
  warnings: TransactionWarning[];
};

export const createTransaction = ({
  input,
  idempotencyKey,
}: {
  input: TransactionInput;
  idempotencyKey: string;
}) =>
  request<CreateTransactionResult>('/transactions', {
    method: 'POST',
    body: input,
    headers: { 'Idempotency-Key': idempotencyKey },
  });

export type TransactionFilter = {
  from?: string;
  to?: string;
  q?: string;
  limit?: number;
};

export const listTransactions = ({ from, to, q, limit = 100 }: TransactionFilter) => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (q) params.set('q', q);
  return request<TransactionSummary[]>(`/transactions?${params.toString()}`);
};

export type LocationSuggestion = {
  location: string;
  count: number;
  last_used_at: string;
};

export const listLocations = ({ q, limit = 5 }: { q: string; limit?: number }) => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (q) params.set('q', q);
  return request<LocationSuggestion[]>(`/transactions/locations?${params.toString()}`);
};

export type UpdateTransactionResult = {
  transaction: Transaction;
  balances_after: Record<string, number>;
  warnings: TransactionWarning[];
};

export const getTransaction = ({ id }: { id: string }) =>
  request<Transaction>(`/transactions/${id}`);

export const updateTransaction = ({ id, input }: { id: string; input: TransactionUpdate }) =>
  request<UpdateTransactionResult>(`/transactions/${id}`, { method: 'PATCH', body: input });

export const deleteTransaction = ({ id }: { id: string }) =>
  request<void>(`/transactions/${id}`, { method: 'DELETE' });

export type TrashedTransaction = TransactionSummary & {
  deleted_at: string;
  permanent_delete_at: string;
};

export const listTrash = () => request<TrashedTransaction[]>('/transactions/trash?limit=100');

export const restoreTransaction = ({ id }: { id: string }) =>
  request<Transaction>(`/transactions/${id}/restore`, { method: 'POST' });

export const purgeTransaction = ({ id }: { id: string }) =>
  request<void>(`/transactions/${id}?permanent=true`, { method: 'DELETE' });

export const attachImage = ({ id, image }: { id: string; image: UploadedImage }) =>
  request<TransactionImage>(`/transactions/${id}/images`, { method: 'POST', body: image });

export const deleteImage = ({ id, imageId }: { id: string; imageId: string }) =>
  request<void>(`/transactions/${id}/images/${imageId}`, { method: 'DELETE' });
