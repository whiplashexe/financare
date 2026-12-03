import { AmountField } from '@/components/amount.field';
import { ChipGroup } from '@/components/chip.group';
import { DateField } from '@/components/date.field';
import { FormField } from '@/components/form.field';
import { OffsetChips } from '@/components/offset.chips';
import { TransactionItems } from '@/components/transaction.items';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import type { Account } from '@/lib/api/accounts';
import type { Category } from '@/lib/api/categories';
import { applyApiError } from '@/lib/api/form.errors';
import type { RecurringPlan, RecurringPlanCreate, RecurringPlanInput } from '@/lib/api/plans';
import {
  FREQUENCIES,
  RECURRING_OFFSETS,
  recurringDefaults,
  recurringSchema,
  repeatLabel,
  unitLabel,
  toRecurringCreate,
  toRecurringInput,
  type RecurringValues,
} from '@/lib/plan.schema';
import { itemsTotal } from '@/lib/transaction.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Switch, View } from 'react-native';

type Props = {
  plan?: RecurringPlan;
  accounts: Account[];
  categories: Category[];
  submitLabel: string;
  onCreate: (input: RecurringPlanCreate) => Promise<unknown>;
  onUpdate: (input: RecurringPlanInput) => Promise<unknown>;
};

export const RecurringPlanForm = ({
  plan,
  accounts,
  categories,
  submitLabel,
  onCreate,
  onUpdate,
}: Props) => {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<RecurringValues>({
    resolver: zodResolver(recurringSchema),
    defaultValues: recurringDefaults({ plan, accountId: accounts[0]?.id ?? '' }),
  });

  const type = watch('type');
  const items = useWatch({ control, name: 'items' });
  const total = itemsTotal({ items });
  const lastTotal = useRef(total);

  useEffect(() => {
    if (total === lastTotal.current) return;
    lastTotal.current = total;
    if (total > 0) setValue('amount', String(total), { shouldValidate: true });
  }, [total, setValue]);

  const frequency = watch('frequency');
  const editing = !!plan;
  const accountOptions = accounts.map((account) => ({ value: account.id, label: account.name }));
  const categoryOptions = categories
    .filter((category) => category.type === type)
    .map((category) => ({ value: category.id, label: category.name }));

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (editing) await onUpdate(toRecurringInput(values));
      else await onCreate(toRecurringCreate(values));
    } catch (e) {
      setFormError(
        applyApiError(e, setError, [
          'name',
          'type',
          'amount',
          'account_id',
          'category_id',
          'frequency',
          'interval',
          'start_date',
          'end_date',
          'reminder_offsets',
          'items',
        ])
      );
    }
  });

  return (
    <View className="gap-8">
      <FormField control={control} name="name" label="Name" placeholder="Rent" maxLength={100} />
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <View className="flex-row gap-2">
            {(['OUTCOME', 'INCOME'] as const).map((value) => (
              <Button
                key={value}
                className="flex-1"
                variant={field.value === value ? 'default' : 'outline'}
                onPress={() => {
                  field.onChange(value);
                  setValue('category_id', '');
                }}>
                <Text>{value === 'OUTCOME' ? 'Outcome' : 'Income'}</Text>
              </Button>
            ))}
          </View>
        )}
      />
      <AmountField control={control} name="amount" label="Amount" />
      <TransactionItems control={control} setValue={setValue} />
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
      <Controller
        control={control}
        name="frequency"
        render={({ field, fieldState }) => (
          <ChipGroup
            label="Repeats"
            options={FREQUENCIES}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="interval"
        render={({ field, fieldState }) => {
          const count = Number(field.value) || 1;
          return (
            <View className="gap-3">
              <Label className="font-grotesk-bold">Every</Label>
              <View className="flex-row items-center gap-3">
                <Input
                  value={field.value}
                  onChangeText={(text) => field.onChange(text.replace(/\D/g, '').slice(0, 3))}
                  onBlur={field.onBlur}
                  keyboardType="number-pad"
                  accessibilityLabel="Repeat interval"
                  aria-invalid={!!fieldState.error}
                  className="w-20 text-center font-grotesk"
                />
                <Text className="font-grotesk-medium">
                  {unitLabel({ frequency, interval: count })}
                </Text>
              </View>
              {fieldState.error ? (
                <Text className="text-sm text-destructive">{fieldState.error.message}</Text>
              ) : (
                <Text className="text-sm text-muted-foreground">
                  {repeatLabel({ frequency, interval: count })}
                </Text>
              )}
            </View>
          );
        }}
      />
      {editing ? (
        <View className="gap-1">
          <Label className="font-grotesk-bold">Started</Label>
          <Text className="text-muted-foreground">
            {plan.start_date} · changes apply to the next periods
          </Text>
        </View>
      ) : (
        <DateField
          control={control}
          name="start_date"
          label="Start date"
          minimumDate={new Date()}
        />
      )}
      <DateField
        control={control}
        name="end_date"
        label="End date (optional)"
        clearable
        placeholder="No end date"
      />
      <OffsetChips control={control} name="reminder_offsets" options={RECURRING_OFFSETS} />
      <Controller
        control={control}
        name="auto_record"
        render={({ field }) => (
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1 gap-1">
              <Label className="font-grotesk-bold">Auto-record</Label>
              <Text className="text-sm text-muted-foreground">
                Record the transaction automatically on the due date
              </Text>
            </View>
            <Switch value={field.value} onValueChange={field.onChange} />
          </View>
        )}
      />
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : submitLabel}</Text>
      </Button>
    </View>
  );
};
