import { AmountInput } from '@/components/amount.input';
import { ChipGroup } from '@/components/chip.group';
import { DateTimeField } from '@/components/date.time.field';
import { FormField } from '@/components/form.field';
import { LocationField } from '@/components/location.field';
import { ReceiptPhotos } from '@/components/receipt.photos';
import { TemplateChips } from '@/components/template.chips';
import { TransactionItems } from '@/components/transaction.items';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import type { Account } from '@/lib/api/accounts';
import type { Category } from '@/lib/api/categories';
import { applyApiError } from '@/lib/api/form.errors';
import type { Template } from '@/lib/api/templates';
import type { TransactionType } from '@/lib/api/transactions';
import type { UploadedImage } from '@/lib/api/uploads';
import { usePhotoUploads } from '@/lib/hooks/use.photo.uploads';
import { formatMoney } from '@/lib/format';
import {
  emptyTransaction,
  itemsTotal,
  templateToValues,
  transactionSchema,
  type TransactionValues,
} from '@/lib/transaction.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, View } from 'react-native';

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

type Props = {
  accounts: Account[];
  categories: Category[];
  initialType?: TransactionType;
  initialDate?: Date;
  submitLabel: string;
  onSubmit: (values: TransactionValues, images: UploadedImage[]) => Promise<unknown>;
  initialValues?: TransactionValues;
  editing?: boolean;
  templates?: Template[];
  onRecordTemplate?: (template: Template) => Promise<'done' | 'incomplete'>;
};

export const TransactionForm = ({
  accounts,
  categories,
  initialType = 'OUTCOME',
  initialDate,
  submitLabel,
  onSubmit,
  initialValues,
  editing = false,
  templates,
  onRecordTemplate,
}: Props) => {
  const [formError, setFormError] = useState<string | null>(null);
  const photos = usePhotoUploads();

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<TransactionValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues:
      initialValues ??
      emptyTransaction({ type: initialType, accountId: accounts[0]?.id ?? '', date: initialDate }),
  });

  const type = watch('type');
  const accountId = watch('account_id');
  const isTransfer = type === 'TRANSFER';
  const amount = watch('amount');
  const templateId = watch('template_id');
  const items = useWatch({ control, name: 'items' });
  const total = itemsTotal({ items });
  const hasItems = !isTransfer && items.length > 0 && total > 0;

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

  const applyTemplate = (template: Template) => {
    setFormError(null);
    reset(templateToValues({ template, date: initialDate }));
  };

  const selectTemplate = (template: Template) => {
    if (template.id === templateId) {
      reset(emptyTransaction({ type, accountId: accounts[0]?.id ?? '', date: initialDate }));
      return;
    }
    if (template.missing.length || !onRecordTemplate) {
      applyTemplate(template);
      return;
    }
    Alert.alert(
      template.name,
      `Record "${template.transaction_name}" for ${formatMoney({ amount: template.amount ?? 0, hidden: false })} now?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Edit first', onPress: () => applyTemplate(template) },
        {
          text: 'Record now',
          onPress: async () => {
            const result = await onRecordTemplate(template);
            if (result === 'incomplete') applyTemplate(template);
          },
        },
      ]
    );
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    if (!editing && values.type === 'TRANSFER') {
      const source = accounts.find((account) => account.id === values.account_id);
      const total = Number(values.amount) + Number(values.admin_fee || 0);
      if (source && total > source.current_balance) {
        setError('amount', { message: `Insufficient balance in ${source.name}` });
        return;
      }
    }
    try {
      await onSubmit(values, photos.uploaded);
    } catch (e) {
      setFormError(
        applyApiError(e, setError, [
          'amount',
          'name',
          'date',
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
    <View className="gap-10">
      {templates ? (
        <TemplateChips templates={templates} selectedId={templateId} onSelect={selectTemplate} />
      ) : null}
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
        icon={ICONS.Name}
        control={control}
        name="name"
        label="Name"
        placeholder={isTransfer ? 'Top up wallet' : 'Lunch'}
      />
      <DateTimeField control={control} name="date" label="Date" />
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
      {editing ? null : <ReceiptPhotos photos={photos} />}
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting || photos.uploading}>
        <Text>
          {isSubmitting ? 'Saving...' : photos.uploading ? 'Uploading photos...' : submitLabel}
        </Text>
      </Button>
    </View>
  );
};
