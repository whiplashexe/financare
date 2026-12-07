import { request } from './client.js';
import type { TransactionType } from './dashboard.js';
import type { CreateTransactionResult, TransactionItemInput } from './transactions.js';

export type TemplateItem = {
	name: string;
	quantity: number;
	unit: string | null;
	total_price: number;
	kind: 'ITEM' | 'TAX' | 'SERVICE';
	rate: number | null;
};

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
	missing: ('amount' | 'account_id' | 'to_account_id')[];
};

export type TemplateInput = Pick<
	Template,
	| 'name'
	| 'type'
	| 'transaction_name'
	| 'amount'
	| 'account_id'
	| 'to_account_id'
	| 'category_id'
	| 'location'
	| 'note'
	| 'tags'
> & { items: TransactionItemInput[] };

export const listTemplates = () => request<Template[]>('/templates');

export const createTemplate = (input: TemplateInput) =>
	request<Template>('/templates', { method: 'POST', body: input });

export const recordTemplate = ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
	request<CreateTransactionResult>(`/templates/${id}/record`, {
		method: 'POST',
		body: {},
		headers: { 'Idempotency-Key': idempotencyKey }
	});

export const createTemplateFromTransaction = ({
	name,
	sourceTransactionId
}: {
	name: string;
	sourceTransactionId: string;
}) =>
	request<Template>('/templates', {
		method: 'POST',
		body: { name, source_transaction_id: sourceTransactionId }
	});
