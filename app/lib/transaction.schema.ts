import type { TransactionInput } from '@/lib/api/transactions';
import z from 'zod';

export type ItemKind = 'ITEM' | 'TAX' | 'SERVICE';

const itemDraft = z.object({
  kind: z.enum(['ITEM', 'TAX', 'SERVICE']),
  name: z.string(),
  quantity: z.string(),
  unit: z.string(),
  total_price: z.string(),
  rate: z.string(),
});

const toNumber = ({ value }: { value: string }) => Number(value.trim().replace(',', '.'));

const rateLineSchema = z.object({
  name: z.string().trim().min(1, 'name required').max(150, 'max 150 characters'),
  rate: z
    .string()
    .trim()
    .regex(/^\d{1,3}([.,]\d{1,2})?$/, 'up to 2 decimals')
    .refine((value) => toNumber({ value }) > 0 && toNumber({ value }) <= 100, '0 to 100 only'),
});

const itemSchema = z.object({
  name: z.string().trim().min(1, 'item name required').max(150, 'max 150 characters'),
  quantity: z
    .string()
    .trim()
    .regex(/^\d+([.,]\d{1,3})?$/, 'up to 3 decimals')
    .refine((value) => Number(value.replace(',', '.')) > 0, 'must be more than 0'),
  unit: z.string().trim().max(20, 'max 20 characters'),
  total_price: z.string().regex(/^\d*$/, 'number only'),
});

export const transactionSchema = z
  .object({
    type: z.enum(['INCOME', 'OUTCOME', 'TRANSFER']),
    amount: z
      .string()
      .min(1, 'amount required')
      .regex(/^\d+$/, 'number only')
      .refine((value) => Number(value) > 0, 'must be more than 0'),
    name: z.string().trim().min(1, 'name required').max(100, 'max 100 characters'),
    account_id: z.string().min(1, 'choose an account'),
    to_account_id: z.string(),
    admin_fee: z.string().regex(/^\d*$/, 'number only'),
    category_id: z.string(),
    items: z.array(itemDraft).max(100, 'max 100 items'),
    location: z.string().trim().max(255, 'max 255 characters'),
    note: z.string().trim().max(1000, 'max 1000 characters'),
  })
  .superRefine((values, ctx) => {
    if (values.type !== 'TRANSFER') {
      values.items.forEach((item, index) => {
        const result = (item.kind === 'ITEM' ? itemSchema : rateLineSchema).safeParse(item);
        if (result.success) return;
        for (const issue of result.error.issues) {
          ctx.addIssue({
            code: 'custom',
            path: ['items', index, ...issue.path],
            message: issue.message,
          });
        }
      });
      return;
    }
    if (!values.to_account_id) {
      ctx.addIssue({ code: 'custom', path: ['to_account_id'], message: 'choose a destination' });
    } else if (values.to_account_id === values.account_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['to_account_id'],
        message: 'destination must be different',
      });
    }
  });

export type TransactionValues = z.infer<typeof transactionSchema>;
export type ItemValues = TransactionValues['items'][number];

export const emptyItem = (): ItemValues => ({
  kind: 'ITEM',
  name: '',
  quantity: '1',
  unit: '',
  total_price: '',
  rate: '',
});

export const rateLine = ({ kind }: { kind: Exclude<ItemKind, 'ITEM'> }): ItemValues => ({
  kind,
  name: kind === 'TAX' ? 'Tax' : 'Service charge',
  quantity: '1',
  unit: '',
  total_price: '',
  rate: kind === 'TAX' ? '11' : '5',
});

const rateOf = ({ item }: { item: Pick<ItemValues, 'rate'> }) => {
  const rate = toNumber({ value: item.rate });
  return Number.isFinite(rate) && rate > 0 && rate <= 100 ? rate : 0;
};

export const applyRates = ({ items }: { items: ItemValues[] }) => {
  const subtotal = items
    .filter((item) => item.kind === 'ITEM')
    .reduce((sum, item) => sum + Number(item.total_price || 0), 0);
  const serviceTotal = items
    .filter((item) => item.kind === 'SERVICE')
    .reduce((sum, item) => sum + Math.round((subtotal * rateOf({ item })) / 100), 0);
  const taxBase = subtotal + serviceTotal;

  return items.map((item) => {
    if (item.kind === 'ITEM') return item.total_price;
    const base = item.kind === 'SERVICE' ? subtotal : taxBase;
    return String(Math.round((base * rateOf({ item })) / 100));
  });
};

export const itemsTotal = ({ items }: { items: Pick<ItemValues, 'total_price'>[] }) =>
  items.reduce((sum, item) => sum + Number(item.total_price || 0), 0);

export const toTransactionInput = (values: TransactionValues): TransactionInput => {
  const input: TransactionInput = {
    type: values.type,
    name: values.name,
    amount: Number(values.amount),
    date: new Date().toISOString(),
    account_id: values.account_id,
  };
  if (values.type === 'TRANSFER') {
    input.to_account_id = values.to_account_id;
    if (values.admin_fee) input.admin_fee = Number(values.admin_fee);
  } else {
    if (values.category_id) input.category_id = values.category_id;
    if (values.items.length) {
      input.items = values.items.map((item) =>
        item.kind === 'ITEM'
          ? {
              name: item.name,
              quantity: toNumber({ value: item.quantity }),
              total_price: Number(item.total_price || 0),
              ...(item.unit ? { unit: item.unit } : {}),
            }
          : {
              name: item.name,
              quantity: 1,
              total_price: Number(item.total_price || 0),
              kind: item.kind,
              rate: toNumber({ value: item.rate }),
            }
      );
    }
  }
  if (values.location) input.location = values.location;
  if (values.note) input.note = values.note;
  return input;
};
