import type { TransactionInput } from '#lib/api/transactions.js';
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
		location: z.string().trim().max(255, 'Location is at most 255 characters'),
		note: z.string().trim().max(1000, 'Note is at most 1000 characters')
	})
	.superRefine((values, ctx) => {
		if (values.type !== 'TRANSFER') return;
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
	} else if (values.category_id) {
		input.category_id = values.category_id;
	}
	if (values.location) input.location = values.location;
	if (values.note) input.note = values.note;
	return input;
};
