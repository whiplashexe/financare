import type { OneTimePlanInput, RecurringPlanCreate } from '#lib/api/plans.js';
import { checkItems, itemDraft, toItemInputs } from '#lib/transaction-items.js';
import z from 'zod';

export const RECURRING_OFFSETS = [0, 1, 3, 7];
export const ONE_TIME_OFFSETS = [1, 3, 7, 14];

export const offsetLabel = (offset: number) =>
	offset === 0 ? 'On the day' : `${offset} ${offset === 1 ? 'day' : 'days'} before`;

const name = z
	.string()
	.trim()
	.min(1, 'Name is required')
	.max(100, 'Name is at most 100 characters');
const amount = z.string().refine((value) => Number(value) > 0, 'Amount must be more than 0');
const offsets = z.array(z.number()).min(1, 'Choose at least one reminder');
const items = z.array(itemDraft).max(100, 'At most 100 items');

export const recurringSchema = (today: string) =>
	z
		.object({
			name,
			type: z.enum(['INCOME', 'OUTCOME']),
			amount,
			account_id: z.string().min(1, 'Choose an account'),
			category_id: z.string(),
			frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']),
			interval: z
				.string()
				.refine((value) => Number(value) >= 1 && Number(value) <= 365, 'Between 1 and 365'),
			start_date: z
				.string()
				.min(1, 'Start date is required')
				.refine((value) => value >= today, 'Start date cannot be in the past'),
			end_date: z.string(),
			reminder_offsets: offsets,
			auto_record: z.boolean(),
			items
		})
		.superRefine((values, ctx) => {
			checkItems({ items: values.items, ctx });
			if (values.end_date && values.end_date <= values.start_date) {
				ctx.addIssue({
					code: 'custom',
					path: ['end_date'],
					message: 'End date must be after the start date'
				});
			}
		});

export const oneTimeSchema = (today: string) =>
	z
		.object({
			name,
			date: z
				.string()
				.min(1, 'Date is required')
				.refine((value) => value >= today, 'Date cannot be in the past'),
			target_amount: amount,
			source_account_id: z.string(),
			location: z.string().trim().max(255, 'Location is at most 255 characters'),
			note: z.string().trim().max(1000, 'Note is at most 1000 characters'),
			reminder_offsets: offsets,
			items
		})
		.superRefine((values, ctx) => checkItems({ items: values.items, ctx }));

export const toRecurringCreate = (
	values: z.infer<ReturnType<typeof recurringSchema>>
): RecurringPlanCreate => ({
	name: values.name,
	type: values.type,
	amount: Number(values.amount),
	account_id: values.account_id,
	category_id: values.category_id || null,
	frequency: values.frequency,
	interval: Number(values.interval),
	start_date: values.start_date,
	...(values.end_date ? { end_date: values.end_date } : {}),
	reminder_offsets: [...values.reminder_offsets].sort((a, b) => a - b),
	auto_record: values.auto_record,
	items: toItemInputs({ items: values.items })
});

export const toOneTimeInput = (
	values: z.infer<ReturnType<typeof oneTimeSchema>>
): OneTimePlanInput => ({
	name: values.name,
	date: values.date,
	target_amount: Number(values.target_amount),
	source_account_id: values.source_account_id || null,
	location: values.location || null,
	note: values.note || null,
	reminder_offsets: [...values.reminder_offsets].sort((a, b) => a - b),
	items: toItemInputs({ items: values.items })
});
