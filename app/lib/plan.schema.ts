import type {
  Frequency,
  OneTimePlan,
  OneTimePlanInput,
  RecurringPlan,
  RecurringPlanCreate,
  RecurringPlanInput,
} from '@/lib/api/plans';
import { checkItems, fromApiItems, itemDraft, toItemInputs } from '@/lib/transaction.schema';
import z from 'zod';

export const RECURRING_OFFSETS = [0, 1, 3, 7];
export const ONE_TIME_OFFSETS = [1, 3, 7, 14];

export const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'YEARLY', label: 'Yearly' },
];

const UNIT: Record<Frequency, string> = {
  DAILY: 'day',
  WEEKLY: 'week',
  MONTHLY: 'month',
  YEARLY: 'year',
};

export const unitLabel = ({ frequency, interval }: { frequency: Frequency; interval: number }) =>
  `${UNIT[frequency]}${interval === 1 ? '' : 's'}`;

export const repeatLabel = ({ frequency, interval }: { frequency: Frequency; interval: number }) =>
  interval <= 1
    ? (FREQUENCIES.find((item) => item.value === frequency)?.label ?? frequency)
    : `Every ${interval} ${unitLabel({ frequency, interval })}`;

export const offsetLabel = ({ offset }: { offset: number }) =>
  offset === 0 ? 'On the day' : `${offset} ${offset === 1 ? 'day' : 'days'} before`;

export const dateToKey = ({ date }: { date: Date }) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const keyToDate = ({ key }: { key: string }) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const offsets = z.array(z.number()).min(1, 'choose at least one reminder');

export const recurringSchema = z
  .object({
    name: z.string().trim().min(1, 'name required').max(100, 'max 100 characters'),
    type: z.enum(['INCOME', 'OUTCOME']),
    amount: z
      .string()
      .regex(/^\d+$/, 'amount required')
      .refine((v) => Number(v) > 0, 'must be more than 0'),
    account_id: z.string().min(1, 'choose an account'),
    category_id: z.string(),
    frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']),
    interval: z
      .string()
      .regex(/^\d+$/, 'enter a number')
      .refine((v) => Number(v) >= 1 && Number(v) <= 365, 'between 1 and 365'),
    start_date: z.date(),
    end_date: z.date().nullable(),
    reminder_offsets: offsets,
    auto_record: z.boolean(),
    items: z.array(itemDraft).max(100, 'max 100 items'),
    editing: z.boolean(),
  })
  .superRefine((values, ctx) => {
    checkItems({ items: values.items, ctx });
    if (!values.editing && values.start_date < startOfToday()) {
      ctx.addIssue({ code: 'custom', path: ['start_date'], message: 'cannot be in the past' });
    }
    if (values.end_date && values.end_date <= values.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'must be after start date' });
    }
  });

export type RecurringValues = z.infer<typeof recurringSchema>;

export const recurringDefaults = ({
  plan,
  accountId,
}: {
  plan?: RecurringPlan;
  accountId: string;
}): RecurringValues => ({
  name: plan?.name ?? '',
  type: plan?.type ?? 'OUTCOME',
  amount: plan ? String(plan.amount) : '',
  account_id: plan?.account_id ?? accountId,
  category_id: plan?.category_id ?? '',
  frequency: plan?.frequency ?? 'MONTHLY',
  interval: plan ? String(plan.interval) : '1',
  start_date: plan ? keyToDate({ key: plan.start_date }) : startOfToday(),
  end_date: plan?.end_date ? keyToDate({ key: plan.end_date }) : null,
  reminder_offsets: plan?.reminder_offsets ?? [0],
  auto_record: plan?.auto_record ?? false,
  items: plan ? fromApiItems({ items: plan.items }) : [],
  editing: !!plan,
});

export const toRecurringInput = (values: RecurringValues): RecurringPlanInput => ({
  name: values.name,
  type: values.type,
  amount: Number(values.amount),
  account_id: values.account_id,
  category_id: values.category_id || null,
  frequency: values.frequency,
  interval: Number(values.interval),
  end_date: values.end_date ? dateToKey({ date: values.end_date }) : null,
  reminder_offsets: [...values.reminder_offsets].sort((a, b) => a - b),
  auto_record: values.auto_record,
  items: toItemInputs({ items: values.items }),
});

export const toRecurringCreate = (values: RecurringValues): RecurringPlanCreate => {
  const { end_date, ...input } = toRecurringInput(values);
  return {
    ...input,
    ...(end_date ? { end_date } : {}),
    start_date: dateToKey({ date: values.start_date }),
  } as RecurringPlanCreate;
};

export const oneTimeSchema = z
  .object({
    name: z.string().trim().min(1, 'name required').max(100, 'max 100 characters'),
    date: z.date(),
    target_amount: z
      .string()
      .regex(/^\d+$/, 'amount required')
      .refine((v) => Number(v) > 0, 'must be more than 0'),
    source_account_id: z.string(),
    location: z.string().trim().max(255, 'max 255 characters'),
    note: z.string().trim().max(1000, 'max 1000 characters'),
    reminder_offsets: offsets,
    items: z.array(itemDraft).max(100, 'max 100 items'),
    keepDate: z.string(),
  })
  .superRefine((values, ctx) => {
    checkItems({ items: values.items, ctx });
    const unchanged = values.keepDate && values.keepDate === dateToKey({ date: values.date });
    if (!unchanged && values.date < startOfToday()) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: 'cannot be in the past' });
    }
  });

export type OneTimeValues = z.infer<typeof oneTimeSchema>;

export const oneTimeDefaults = ({
  plan,
  date,
}: {
  plan?: OneTimePlan;
  date?: string;
}): OneTimeValues => ({
  name: plan?.name ?? '',
  date: plan ? keyToDate({ key: plan.date }) : date ? keyToDate({ key: date }) : startOfToday(),
  target_amount: plan ? String(plan.target_amount) : '',
  source_account_id: plan?.source_account_id ?? '',
  location: plan?.location ?? '',
  note: plan?.note ?? '',
  reminder_offsets: plan?.reminder_offsets ?? [1],
  items: plan ? fromApiItems({ items: plan.items }) : [],
  keepDate: plan ? plan.date : '',
});

export const toOneTimeInput = (values: OneTimeValues): OneTimePlanInput => ({
  name: values.name,
  date: dateToKey({ date: values.date }),
  target_amount: Number(values.target_amount),
  source_account_id: values.source_account_id || null,
  location: values.location || null,
  note: values.note || null,
  reminder_offsets: [...values.reminder_offsets].sort((a, b) => a - b),
  items: toItemInputs({ items: values.items }),
});
