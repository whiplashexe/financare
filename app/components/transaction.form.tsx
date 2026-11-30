import { AmountInput } from '@/components/amount.input';
import { FormField } from '@/components/form.field';
import { LocationField } from '@/components/location.field';
import { TransactionItems } from '@/components/transaction.items';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import type { Account } from '@/lib/api/accounts';
import type { Category } from '@/lib/api/categories';
import { applyApiError } from '@/lib/api/form.errors';
import type { TransactionInput, TransactionType } from '@/lib/api/transactions';
import { formatMoney } from '@/lib/format';
import {
  itemsTotal,
  toTransactionInput,
  transactionSchema,
  type TransactionValues,
} from '@/lib/transaction.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

const TYPES: { value: TransactionType; label: string }[] = [
  { value: 'OUTCOME', label: 'Outcome' },
  { value: 'INCOME', label: 'Income' },
  { value: 'TRANSFER', label: 'Transfer' },
];

const AMOUNT_LABEL: Record<TransactionType, string> = {
  OUTCOME: 'Amount spent',
  INCOME: 'Amount received',
  TRANSFER: 'Amount to transfer',
};

type ChipOption = { value: string; label: string };

type ChipGroupProps = {
  label: string;
  options: ChipOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  allowClear?: boolean;
};

const ChipGroup = ({ label, options, value, onChange, error, allowClear }: ChipGroupProps) => (
  <View className="gap-1.5">
    <Label>{label}</Label>
    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Button
            key={option.value}
            size="sm"
            variant={selected ? 'default' : 'outline'}
            onPress={() => onChange(selected && allowClear ? '' : option.value)}>
            <Text>{option.label}</Text>
          </Button>
        );
      })}
    </View>
    {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
  </View>
);

type Props = {
  accounts: Account[];
  categories: Category[];
  initialType?: TransactionType;
  submitLabel: string;
  onSubmit: (input: TransactionInput) => Promise<unknown>;
};

export const TransactionForm = ({
  accounts,
  categories,
  initialType = 'OUTCOME',
  submitLabel,
  onSubmit,
}: Props) => {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<TransactionValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: initialType,
      amount: '',
      name: '',
      account_id: accounts[0]?.id ?? '',
      to_account_id: '',
      admin_fee: '',
      category_id: '',
      items: [],
      location: '',
      note: '',
    },
  });

  const type = watch('type');
  const accountId = watch('account_id');
  const isTransfer = type === 'TRANSFER';
  const amount = watch('amount');
  const items = useWatch({ control, name: 'items' });
  const total = itemsTotal({ items });
  const hasItems = !isTransfer && items.length > 0 && total > 0;

  useEffect(() => {
    if (total > 0) setValue('amount', String(total), { shouldValidate: true });
  }, [total, setValue]);

  const accountOptions = accounts.map((account) => ({ value: account.id, label: account.name }));
  const destinationOptions = accountOptions.filter((option) => option.value !== accountId);
  const categoryOptions = categories
    .filter((category) => category.type === type)
    .map((category) => ({ value: category.id, label: category.name }));

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    if (values.type === 'TRANSFER') {
      const source = accounts.find((account) => account.id === values.account_id);
      const total = Number(values.amount) + Number(values.admin_fee || 0);
      if (source && total > source.current_balance) {
        setError('amount', { message: `Insufficient balance in ${source.name}` });
        return;
      }
    }
    try {
      await onSubmit(toTransactionInput(values));
    } catch (e) {
      setFormError(
        applyApiError(e, setError, [
          'amount',
          'name',
          'account_id',
          'to_account_id',
          'admin_fee',
          'category_id',
          'items',
          'location',
          'note',
        ])
      );
    }
  });

  return (
    <View className="gap-4">
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <View className="flex-row gap-2">
            {TYPES.map((item) => (
              <Button
                key={item.value}
                className="flex-1"
                variant={field.value === item.value ? 'default' : 'outline'}
                onPress={() => {
                  field.onChange(item.value);
                  setValue('category_id', '');
                }}>
                <Text>{item.label}</Text>
              </Button>
            ))}
          </View>
        )}
      />
      <AmountInput control={control} name="amount" label={AMOUNT_LABEL[type]} />
      {hasItems ? (
        <Text className="-mt-4 text-center text-sm text-muted-foreground">
          {amount === String(total)
            ? 'Updated from items'
            : `Items total ${formatMoney({ amount: total, hidden: false })} · difference ${formatMoney({ amount: Math.abs(Number(amount || 0) - total), hidden: false })}`}
        </Text>
      ) : null}
      <FormField
        control={control}
        name="name"
        label="Name"
        placeholder={isTransfer ? 'Top up wallet' : 'Lunch'}
      />
      <Controller
        control={control}
        name="account_id"
        render={({ field, fieldState }) => (
          <ChipGroup
            label={isTransfer ? 'From account' : 'Account'}
            options={accountOptions}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      {isTransfer ? (
        <>
          <Controller
            control={control}
            name="to_account_id"
            render={({ field, fieldState }) => (
              <ChipGroup
                label="To account"
                options={destinationOptions}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <FormField
            control={control}
            name="admin_fee"
            label="Admin fee (optional)"
            keyboardType="number-pad"
            placeholder="0"
          />
        </>
      ) : (
        <>
          <Controller
            control={control}
            name="category_id"
            render={({ field, fieldState }) => (
              <ChipGroup
                label="Category (optional)"
                options={categoryOptions}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                allowClear
              />
            )}
          />
          <TransactionItems control={control} setValue={setValue} />
        </>
      )}
      <LocationField control={control} name="location" label="Location (optional)" />
      <FormField control={control} name="note" label="Note (optional)" multiline />
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : submitLabel}</Text>
      </Button>
    </View>
  );
};
