import { ChipGroup } from '@/components/chip.group';
import { FormField } from '@/components/form.field';
import { LocationField } from '@/components/location.field';
import { TransactionItems } from '@/components/transaction.items';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import type { Account } from '@/lib/api/accounts';
import type { Category } from '@/lib/api/categories';
import { applyApiError } from '@/lib/api/form.errors';
import type { Template, TemplateInput } from '@/lib/api/templates';
import type { TransactionType } from '@/lib/api/transactions';
import { toDigits, withDots } from '@/lib/format';
import {
  templateDefaults,
  templateSchema,
  toTemplateInput,
  type TemplateValues,
} from '@/lib/template.schema';
import { itemsTotal } from '@/lib/transaction.schema';
import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

const TYPES: { value: TransactionType; label: string }[] = [
  { value: 'OUTCOME', label: 'Outcome' },
  { value: 'INCOME', label: 'Income' },
  { value: 'TRANSFER', label: 'Transfer' },
];

type Props = {
  template?: Template;
  accounts: Account[];
  categories: Category[];
  submitLabel: string;
  onSubmit: (input: TemplateInput) => Promise<unknown>;
};

export const TemplateForm = ({ template, accounts, categories, submitLabel, onSubmit }: Props) => {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<TemplateValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: templateDefaults({ template }),
  });

  const type = watch('type');
  const accountId = watch('account_id');
  const isTransfer = type === 'TRANSFER';
  const items = useWatch({ control, name: 'items' });
  const total = itemsTotal({ items });

  const lastTotal = useRef(total);

  useEffect(() => {
    if (total === lastTotal.current) return;
    lastTotal.current = total;
    if (total > 0) setValue('amount', String(total), { shouldValidate: true });
  }, [total, setValue]);

  const accountOptions = accounts.map((account) => ({ value: account.id, label: account.name }));
  const destinationOptions = accountOptions.filter((option) => option.value !== accountId);
  const categoryOptions = categories
    .filter((category) => category.type === type)
    .map((category) => ({ value: category.id, label: category.name }));

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(toTemplateInput(values));
    } catch (e) {
      setFormError(
        applyApiError(e, setError, [
          'name',
          'type',
          'transaction_name',
          'amount',
          'account_id',
          'to_account_id',
          'category_id',
          'location',
          'note',
          'items',
        ])
      );
    }
  });

  return (
    <View className="gap-8">
      <FormField
        icon={ICONS.Name}
        control={control}
        name="name"
        label="Template name"
        placeholder="Office lunch"
        maxLength={50}
      />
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
                  setValue('to_account_id', '');
                  if (item.value === 'TRANSFER') setValue('items', []);
                }}>
                <Text>{item.label}</Text>
              </Button>
            ))}
          </View>
        )}
      />
      <FormField
        control={control}
        name="transaction_name"
        label="Transaction name"
        placeholder={isTransfer ? 'Top up wallet' : 'Lunch'}
        maxLength={100}
      />
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <View className="gap-3">
            <Label>Amount (optional)</Label>
            <View
              className={cn(
                'h-10 flex-row items-center rounded-full border border-input px-3',
                fieldState.error && 'border-destructive'
              )}>
              <Text className="text-muted-foreground">Rp </Text>
              <Input
                value={withDots({ digits: field.value })}
                onChangeText={(text) => field.onChange(toDigits({ text }))}
                onBlur={field.onBlur}
                placeholder="Ask every time"
                keyboardType="number-pad"
                accessibilityLabel="Amount"
                className="h-auto flex-1 border-0 bg-transparent px-0 font-grotesk dark:bg-transparent"
              />
            </View>
            {fieldState.error ? (
              <Text className="text-sm text-destructive">{fieldState.error.message}</Text>
            ) : (
              <Text className="text-sm text-muted-foreground">
                Leave empty to enter the amount each time
              </Text>
            )}
          </View>
        )}
      />
      <Controller
        control={control}
        name="account_id"
        render={({ field, fieldState }) => (
          <ChipGroup
            label={isTransfer ? 'From account (optional)' : 'Account (optional)'}
            options={accountOptions}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            allowClear
          />
        )}
      />
      {isTransfer ? (
        <Controller
          control={control}
          name="to_account_id"
          render={({ field, fieldState }) => (
            <ChipGroup
              label="To account (optional)"
              options={destinationOptions}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              allowClear
            />
          )}
        />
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
