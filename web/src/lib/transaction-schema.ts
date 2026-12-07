import type { TransactionInput, TransactionUpdate } from '#lib/api/transactions.js';
import { checkItems, itemDraft, toItemInputs } from '#lib/transaction-items.js';
import z from 'zod';

export const transactionSchema = z
	.object({
		type: z.enum(['INCOME', 'OUTCOME', 'TRANSFER']),
		amount: z
			.string()
			.min(1, 'Amount is required')
			.refine((value) => Number(value) > 0, 'Amount must be more than 0'),
		name: z.string().trim().min(1, 'Name is required').max(100, 'Name is at most 100 characters'),
		date: z
			.string()
			.min(1, 'Date is required')
			.refine((value) => new Date(value).getTime() <= Date.now() + 60_000, {
				message: 'Date cannot be in the future'
			}),
		account_id: z.string().min(1, 'Choose an account'),
		to_account_id: z.string(),
		admin_fee: z.string(),
		category_id: z.string(),
		items: z.array(itemDraft).max(100, 'At most 100 items'),
		tags: z.array(z.string()),
		template_id: z.string(),
		location: z.string().trim().max(255, 'Location is at most 255 characters'),
		note: z.string().trim().max(1000, 'Note is at most 1000 characters')
	})
	.superRefine((values, ctx) => {
		if (values.type !== 'TRANSFER') {
			checkItems({ items: values.items, ctx });
			return;
		}
		if (!values.to_account_id) {
			ctx.addIssue({ code: 'custom', path: ['to_account_id'], message: 'Choose a destination' });
		} else if (values.to_account_id === values.account_id) {
			ctx.addIssue({
				code: 'custom',
				path: ['to_account_id'],
				message: 'Destination must be different'
			});
		}
	});

export type TransactionValues = z.infer<typeof transactionSchema>;

export const toTransactionInput = (values: TransactionValues): TransactionInput => {
	const input: TransactionInput = {
		type: values.type,
		name: values.name,
		amount: Number(values.amount),
		date: new Date(values.date).toISOString(),
		account_id: values.account_id
	};
	if (values.type === 'TRANSFER') {
		input.to_account_id = values.to_account_id;
		if (values.admin_fee) input.admin_fee = Number(values.admin_fee);
	} else {
		if (values.category_id) input.category_id = values.category_id;
		if (values.items.length) input.items = toItemInputs({ items: values.items });
	}
	if (values.location) input.location = values.location;
	if (values.note) input.note = values.note;
	if (values.tags.length) input.tags = values.tags;
	if (values.template_id) input.template_id = values.template_id;
	return input;
};

export const toTransactionUpdate = (values: TransactionValues): TransactionUpdate => {
	const isTransfer = values.type === 'TRANSFER';
	return {
		type: values.type,
		name: values.name,
		amount: Number(values.amount),
		date: new Date(values.date).toISOString(),
		account_id: values.account_id,
		to_account_id: isTransfer ? values.to_account_id : null,
		...(isTransfer ? { admin_fee: Number(values.admin_fee || 0) } : {}),
		category_id: !isTransfer && values.category_id ? values.category_id : null,
		location: values.location || null,
		note: values.note || null,
		tags: values.tags,
		items: isTransfer ? [] : toItemInputs({ items: values.items })
	};
};
