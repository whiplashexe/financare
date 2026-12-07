import { request } from './client.js';
import type { TemplateItem } from './templates.js';
import type { TransactionSummary, TransactionType } from './dashboard.js';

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

export type CreateTransactionResult = {
	transaction: { id: string };
	warnings: { code: 'NEGATIVE_BALANCE'; account_id: string; balance_after: number }[];
};

export const createTransaction = ({
	input,
	idempotencyKey
}: {
	input: TransactionInput;
	idempotencyKey: string;
}) =>
	request<CreateTransactionResult>('/transactions', {
		method: 'POST',
		body: input,
		headers: { 'Idempotency-Key': idempotencyKey }
	});

export const listTransactions = ({
	from,
	to,
	q,
	limit = 100
}: {
	from?: string;
	to?: string;
	q?: string;
	limit?: number;
}) => {
	const params = new URLSearchParams({ limit: String(limit) });
	if (from) params.set('from', from);
	if (to) params.set('to', to);
	if (q) params.set('q', q);
	return request<TransactionSummary[]>(`/transactions?${params.toString()}`);
};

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
	location: string | null;
	note: string | null;
	tags: string[];
	source: 'MANUAL' | 'AUTO';
	items: TemplateItem[];
	items_total: number;
	images: { id: string; url: string }[];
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

export const getTransaction = (id: string) => request<Transaction>(`/transactions/${id}`);

export const updateTransaction = ({ id, input }: { id: string; input: TransactionUpdate }) =>
	request<{ warnings: CreateTransactionResult['warnings'] }>(`/transactions/${id}`, {
		method: 'PATCH',
		body: input
	});

export const deleteTransaction = (id: string) =>
	request<void>(`/transactions/${id}`, { method: 'DELETE' });

export type TrashedTransaction = TransactionSummary & {
	deleted_at: string;
	permanent_delete_at: string;
};

export const listTrash = () => request<TrashedTransaction[]>('/transactions/trash?limit=100');

export const restoreTransaction = (id: string) =>
	request<unknown>(`/transactions/${id}/restore`, { method: 'POST', body: {} });

export const purgeTransaction = (id: string) =>
	request<void>(`/transactions/${id}?permanent=true`, { method: 'DELETE' });
