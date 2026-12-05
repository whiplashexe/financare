import { AmountField } from '@/components/amount.field';
import { ChipGroup } from '@/components/chip.group';
import { DateTimeField } from '@/components/date.time.field';
import { TransactionItems } from '@/components/transaction.items';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { Account } from '@/lib/api/accounts';
import { applyApiError } from '@/lib/api/form.errors';
import type { RecordInput } from '@/lib/api/plans';
import { recordSchema, toRecordInput, type RecordValues } from '@/lib/record.schema';
import { itemsTotal } from '@/lib/transaction.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

type Props = {
  defaults: RecordValues;
  accounts: Account[];
  submitLabel: string;
  onSubmit: (input: RecordInput) => Promise<unknown>;
};

export const PlanRecordForm = ({ defaults, accounts, submitLabel, onSubmit }: Props) => {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { isSubmitting },
  } = useForm<RecordValues>({
    resolver: zodResolver(recordSchema),
    defaultValues: defaults,
  });

  const items = useWatch({ control, name: 'items' });
  const total = itemsTotal({ items });
  const lastTotal = useRef(total);

  useEffect(() => {
    if (total === lastTotal.current) return;
    lastTotal.current = total;
    if (total > 0) setValue('amount', String(total), { shouldValidate: true });
  }, [total, setValue]);

  const accountOptions = accounts.map((account) => ({ value: account.id, label: account.name }));

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(toRecordInput(values));
    } catch (e) {
      setFormError(applyApiError(e, setError, ['amount', 'date', 'account_id', 'items']));
    }
  });

  return (
    <View className="gap-8">
      <AmountField control={control} name="amount" label="Amount" />
      <Controller
        control={control}
        name="account_id"
        render={({ field, fieldState }) => (
          <ChipGroup
            label="Account"
            options={accountOptions}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <DateTimeField control={control} name="date" label="Date" />
      <TransactionItems control={control} setValue={setValue} />
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : submitLabel}</Text>
      </Button>
    </View>
  );
};
