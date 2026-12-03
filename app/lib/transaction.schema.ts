import type { Template } from '@/lib/api/templates';
import type {
  Transaction,
  TransactionInput,
  TransactionItem,
  TransactionItemInput,
  TransactionUpdate,
} from '@/lib/api/transactions';
import z from 'zod';

export type ItemKind = 'ITEM' | 'TAX' | 'SERVICE';

export const itemDraft = z.object({
  kind: z.enum(['ITEM', 'TAX', 'SERVICE']),
  name: z.string(),
  quantity: z.string(),
  unit: z.string(),
  unit_price: z.string(),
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
  unit_price: z.string().regex(/^\d*$/, 'number only'),
});

export type ItemValues = z.infer<typeof itemDraft>;

export const checkItems = ({ items, ctx }: { items: ItemValues[]; ctx: z.RefinementCtx }) => {
  items.forEach((item, index) => {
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
};

export const transactionSchema = z
  .object({
    type: z.enum(['INCOME', 'OUTCOME', 'TRANSFER']),
    amount: z
      .string()
      .min(1, 'amount required')
      .regex(/^\d+$/, 'number only')
      .refine((value) => Number(value) > 0, 'must be more than 0'),
    name: z.string().trim().min(1, 'name required').max(100, 'max 100 characters'),
    date: z.date(),
    account_id: z.string().min(1, 'choose an account'),
    to_account_id: z.string(),
    admin_fee: z.string().regex(/^\d*$/, 'number only'),
    category_id: z.string(),
    items: z.array(itemDraft).max(100, 'max 100 items'),
    location: z.string().trim().max(255, 'max 255 characters'),
    note: z.string().trim().max(1000, 'max 1000 characters'),
    tags: z.array(z.string()),
    template_id: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.date.getTime() > Date.now() + 60_000) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: 'cannot be in the future' });
    }
    if (values.type !== 'TRANSFER') {
      checkItems({ items: values.items, ctx });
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

export const toItemInputs = ({ items }: { items: ItemValues[] }): TransactionItemInput[] =>
  items.map((item) =>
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

export const fromApiItems = ({ items }: { items: TransactionItem[] }): ItemValues[] =>
  items.map((item) => ({
    kind: item.kind,
    name: item.name,
    quantity: String(item.quantity),
    unit: item.unit ?? '',
    unit_price: String(Math.round(item.total_price / (item.quantity || 1))),
    total_price: String(item.total_price),
    rate: item.rate === null ? '' : String(item.rate),
  }));

export const dateFromKey = ({ key }: { key?: string }) => {
  const match = key?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return undefined;
  const now = new Date();
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    now.getHours(),
    now.getMinutes()
  );
  return date.getTime() > now.getTime() ? now : date;
};

export const emptyTransaction = ({
  type,
  accountId,
  date,
}: {
  type: TransactionValues['type'];
  accountId: string;
  date?: Date;
}): TransactionValues => ({
  type,
  amount: '',
  name: '',
  date: date ?? new Date(),
  account_id: accountId,
  to_account_id: '',
  admin_fee: '',
  category_id: '',
  items: [],
  location: '',
  note: '',
  tags: [],
  template_id: '',
});

export const templateToValues = ({
  template,
  date,
}: {
  template: Template;
  date?: Date;
}): TransactionValues => ({
  ...emptyTransaction({ type: template.type, accountId: template.account_id ?? '', date }),
  amount: template.amount ? String(template.amount) : '',
  name: template.transaction_name,
  to_account_id: template.to_account_id ?? '',
  category_id: template.category_id ?? '',
  location: template.location ?? '',
  note: template.note ?? '',
  tags: template.tags,
  items: fromApiItems({ items: template.items }),
  template_id: template.id,
});

export const transactionToValues = ({
  transaction,
}: {
  transaction: Transaction;
}): TransactionValues => ({
  ...emptyTransaction({ type: transaction.type, accountId: transaction.account_id }),
  amount: String(transaction.amount),
  name: transaction.name,
  date: new Date(transaction.date),
  to_account_id: transaction.to_account_id ?? '',
  admin_fee: transaction.admin_fee ? String(transaction.admin_fee) : '',
  category_id: transaction.category_id ?? '',
  items: fromApiItems({ items: transaction.items }),
  location: transaction.location ?? '',
  note: transaction.note ?? '',
  tags: transaction.tags,
});

export const toTransactionUpdate = (values: TransactionValues): TransactionUpdate => {
  const isTransfer = values.type === 'TRANSFER';
  return {
    type: values.type,
    name: values.name,
    amount: Number(values.amount),
    date: values.date.toISOString(),
    account_id: values.account_id,
    to_account_id: isTransfer ? values.to_account_id : null,
    ...(isTransfer ? { admin_fee: Number(values.admin_fee || 0) } : {}),
    category_id: !isTransfer && values.category_id ? values.category_id : null,
    location: values.location || null,
    note: values.note || null,
    tags: values.tags,
    items: isTransfer ? [] : toItemInputs({ items: values.items }),
  };
};

export const emptyItem = (): ItemValues => ({
  kind: 'ITEM',
  name: '',
  quantity: '1',
  unit: '',
  unit_price: '',
  total_price: '',
  rate: '',
});

export const rateLine = ({ kind }: { kind: Exclude<ItemKind, 'ITEM'> }): ItemValues => ({
  kind,
  name: kind === 'TAX' ? 'Tax' : 'Service charge',
  quantity: '1',
  unit: '',
  unit_price: '',
  total_price: '',
  rate: kind === 'TAX' ? '11' : '5',
});

const rateOf = ({ item }: { item: Pick<ItemValues, 'rate'> }) => {
  const rate = toNumber({ value: item.rate });
  return Number.isFinite(rate) && rate > 0 && rate <= 100 ? rate : 0;
};

export const lineTotal = ({ item }: { item: Pick<ItemValues, 'quantity' | 'unit_price'> }) => {
  if (!item.unit_price) return '';
  const quantity = toNumber({ value: item.quantity });
  if (!Number.isFinite(quantity) || quantity <= 0) return '0';
  return String(Math.round(quantity * Number(item.unit_price)));
};

export const applyRates = ({ items }: { items: ItemValues[] }) => {
  const subtotal = items
    .filter((item) => item.kind === 'ITEM')
    .reduce((sum, item) => sum + Number(lineTotal({ item }) || 0), 0);
  const serviceTotal = items
    .filter((item) => item.kind === 'SERVICE')
    .reduce((sum, item) => sum + Math.round((subtotal * rateOf({ item })) / 100), 0);
  const taxBase = subtotal + serviceTotal;

  return items.map((item) => {
    if (item.kind === 'ITEM') return lineTotal({ item });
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
    date: values.date.toISOString(),
    account_id: values.account_id,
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
