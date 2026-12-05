import type { RecordInput } from '@/lib/api/plans';
import type { TemplateItem } from '@/lib/api/templates';
import { checkItems, fromApiItems, itemDraft, toItemInputs } from '@/lib/transaction.schema';
import z from 'zod';

export const recordSchema = z
  .object({
    amount: z
      .string()
      .regex(/^\d+$/, 'amount required')
      .refine((value) => Number(value) > 0, 'must be more than 0'),
    date: z.date(),
    account_id: z.string().min(1, 'choose an account'),
    items: z.array(itemDraft).max(100, 'max 100 items'),
  })
  .superRefine((values, ctx) => {
    checkItems({ items: values.items, ctx });
    if (values.date.getTime() > Date.now() + 60_000) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: 'cannot be in the future' });
    }
  });

export type RecordValues = z.infer<typeof recordSchema>;

export const recordDefaults = ({
  amount,
  accountId,
  items,
}: {
  amount: number;
  accountId: string;
  items: TemplateItem[];
}): RecordValues => ({
  amount: String(amount),
  date: new Date(),
  account_id: accountId,
  items: fromApiItems({ items }),
});

export const toRecordInput = (values: RecordValues): RecordInput => ({
  amount: Number(values.amount),
  date: values.date.toISOString(),
  account_id: values.account_id,
  items: toItemInputs({ items: values.items }),
});
