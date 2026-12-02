import { request } from '@/lib/api/client';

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
