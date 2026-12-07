import { request } from './client.js';
import type { TransactionType } from './dashboard.js';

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
