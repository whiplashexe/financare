import { AmountField } from '@/components/amount.field';
import { ChipGroup } from '@/components/chip.group';
import { DateField } from '@/components/date.field';
import { FormField } from '@/components/form.field';
import { LocationField } from '@/components/location.field';
import { OffsetChips } from '@/components/offset.chips';
import { TransactionItems } from '@/components/transaction.items';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { Account } from '@/lib/api/accounts';
import { applyApiError } from '@/lib/api/form.errors';
import type { OneTimePlan, OneTimePlanInput } from '@/lib/api/plans';
import {
  ONE_TIME_OFFSETS,
  oneTimeDefaults,
  oneTimeSchema,
  toOneTimeInput,
  type OneTimeValues,
} from '@/lib/plan.schema';
import { itemsTotal } from '@/lib/transaction.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

type Props = {
  plan?: OneTimePlan;
  initialDate?: string;
  accounts: Account[];
  submitLabel: string;
  onSubmit: (input: OneTimePlanInput) => Promise<unknown>;
};

export const OneTimePlanForm = ({ plan, initialDate, accounts, submitLabel, onSubmit }: Props) => {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { isSubmitting },
  } = useForm<OneTimeValues>({
    resolver: zodResolver(oneTimeSchema),
    defaultValues: oneTimeDefaults({ plan, date: initialDate }),
  });

  const items = useWatch({ control, name: 'items' });
  const total = itemsTotal({ items });
  const lastTotal = useRef(total);

  useEffect(() => {
    if (total === lastTotal.current) return;
    lastTotal.current = total;
    if (total > 0) setValue('target_amount', String(total), { shouldValidate: true });
  }, [total, setValue]);

  const accountOptions = accounts.map((account) => ({ value: account.id, label: account.name }));

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(toOneTimeInput(values));
    } catch (e) {
      const fields = [
        'name',
        'date',
        'target_amount',
        'source_account_id',
        'location',
        'note',
      ] as const;
      setFormError(applyApiError(e, setError, [...fields, 'reminder_offsets', 'items']));
    }
  });

  return (
    <View className="gap-8">
      <FormField
        control={control}
        name="name"
        label="Name"
        placeholder="Annual insurance"
        maxLength={100}
      />
      <DateField
        control={control}
        name="date"
        label="Date"
        minimumDate={plan ? undefined : new Date()}
      />
      <AmountField control={control} name="target_amount" label="Funds to prepare" />
      <TransactionItems control={control} setValue={setValue} />
      <Controller
        control={control}
        name="source_account_id"
        render={({ field, fieldState }) => (
          <ChipGroup
            label="Source account (optional)"
            options={accountOptions}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            allowClear
          />
        )}
      />
      <LocationField control={control} name="location" label="Location (optional)" />
      <FormField control={control} name="note" label="Note (optional)" multiline />
      <OffsetChips control={control} name="reminder_offsets" options={ONE_TIME_OFFSETS} />
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : submitLabel}</Text>
      </Button>
    </View>
  );
};
