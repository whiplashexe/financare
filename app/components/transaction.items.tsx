import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import { formatMoney, toDigits, withDots } from '@/lib/format';
import {
  applyRates,
  emptyItem,
  itemsTotal,
  rateLine,
  type ItemValues,
} from '@/lib/transaction.schema';
import { cn } from '@/lib/utils';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { useEffect } from 'react';
import {
  Control,
  Controller,
  UseFormSetValue,
  useFieldArray,
  useFormState,
  useWatch,
} from 'react-hook-form';
import { Pressable, View } from 'react-native';

type ItemsForm = { items: ItemValues[] };

type Props<T extends ItemsForm> = {
  control: Control<T>;
  setValue: UseFormSetValue<T>;
};

const FieldError = ({ message }: { message?: string }) =>
  message ? <Text className="text-xs text-destructive">{message}</Text> : null;

const KIND_LABEL = { TAX: 'Tax', SERVICE: 'Service' } as const;

export const TransactionItems = <T extends ItemsForm>(props: Props<T>) => {
  const control = props.control as unknown as Control<ItemsForm>;
  const setValue = props.setValue as unknown as UseFormSetValue<ItemsForm>;
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const items = useWatch({ control, name: 'items' }) ?? [];
  const total = itemsTotal({ items });
  const { errors } = useFormState({ control, name: 'items' });
  const computed = applyRates({ items });
  const computedKey = computed.join('|');
  const lineCount = items.filter((item) => item.kind === 'ITEM').length;
  const full = fields.length >= 100;

  useEffect(() => {
    computed.forEach((price, index) => {
      const item = items[index];
      if (item && item.total_price !== price) {
        setValue(`items.${index}.total_price`, price);
      }
    });
  }, [computedKey]);

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Label>Items (optional)</Label>
        {fields.length ? (
          <Text className="text-sm text-muted-foreground">
            {lineCount} {lineCount === 1 ? 'item' : 'items'} ·{' '}
            {formatMoney({ amount: total, hidden: false })}
          </Text>
        ) : null}
      </View>
      {fields.map((field, index) => {
        const rowErrors = errors.items?.[index];
        const kind = items[index]?.kind ?? field.kind;

        const nameInput = (
          <Controller
            control={control}
            name={`items.${index}.name`}
            render={({ field: input, fieldState }) => (
              <Input
                value={input.value}
                onChangeText={input.onChange}
                onBlur={input.onBlur}
                aria-invalid={!!fieldState.error}
                placeholder={kind === 'ITEM' ? 'Item name' : 'Name, e.g. PPN'}
                maxLength={150}
                className="flex-1 font-grotesk"
              />
            )}
          />
        );

        const removeButton = (
          <Pressable
            hitSlop={8}
            onPress={() => remove(index)}
            accessibilityLabel={`Remove line ${index + 1}`}>
            <HugeIcon icon={Cancel01Icon} size={20} className="text-muted-foreground" />
          </Pressable>
        );

        if (kind !== 'ITEM') {
          return (
            <View
              key={field.id}
              className="gap-2 rounded-3xl border border-dashed border-border p-3">
              <View className="flex-row items-center gap-2">
                <View className="rounded-full bg-muted px-2 py-0.5">
                  <Text className="font-grotesk-medium text-xs">{KIND_LABEL[kind]}</Text>
                </View>
                {nameInput}
                {removeButton}
              </View>
              <View className="flex-row items-center gap-2">
                <Controller
                  control={control}
                  name={`items.${index}.rate`}
                  render={({ field: input, fieldState }) => (
                    <View
                      className={cn(
                        'h-10 w-24 flex-row items-center rounded-full border border-input px-3',
                        fieldState.error && 'border-destructive'
                      )}>
                      <Input
                        value={input.value}
                        onChangeText={input.onChange}
                        onBlur={input.onBlur}
                        keyboardType="decimal-pad"
                        accessibilityLabel={`${KIND_LABEL[kind]} rate`}
                        className="h-auto flex-1 border-0 bg-transparent px-0 text-right font-grotesk dark:bg-transparent"
                      />
                      <Text className="text-muted-foreground"> %</Text>
                    </View>
                  )}
                />
                <Text className="flex-1 text-right font-grotesk-semibold">
                  {formatMoney({ amount: Number(computed[index] || 0), hidden: false })}
                </Text>
              </View>
              <FieldError message={rowErrors?.name?.message} />
              <FieldError message={rowErrors?.rate?.message} />
            </View>
          );
        }

        return (
          <View key={field.id} className="gap-2 rounded-3xl border border-border bg-card p-3">
            <View className="flex-row items-center gap-2">
              {nameInput}
              {removeButton}
            </View>
            <View className="flex-row gap-2">
              <Controller
                control={control}
                name={`items.${index}.quantity`}
                render={({ field: input, fieldState }) => (
                  <Input
                    value={input.value}
                    onChangeText={input.onChange}
                    onBlur={input.onBlur}
                    aria-invalid={!!fieldState.error}
                    placeholder="Qty"
                    keyboardType="decimal-pad"
                    accessibilityLabel="Quantity"
                    className="w-16 text-center font-grotesk"
                  />
                )}
              />
              <Controller
                control={control}
                name={`items.${index}.unit`}
                render={({ field: input, fieldState }) => (
                  <Input
                    value={input.value}
                    onChangeText={input.onChange}
                    onBlur={input.onBlur}
                    aria-invalid={!!fieldState.error}
                    placeholder="Unit"
                    maxLength={20}
                    autoCapitalize="none"
                    className="w-20 font-grotesk"
                  />
                )}
              />
              <Controller
                control={control}
                name={`items.${index}.unit_price`}
                render={({ field: input, fieldState }) => (
                  <View
                    className={cn(
                      'h-10 flex-1 flex-row items-center rounded-full border border-input px-3',
                      fieldState.error && 'border-destructive'
                    )}>
                    <Text className="text-muted-foreground">Rp </Text>
                    <Input
                      value={withDots({ digits: input.value })}
                      onChangeText={(text) => input.onChange(toDigits({ text }))}
                      onBlur={input.onBlur}
                      placeholder="Price / unit"
                      keyboardType="number-pad"
                      accessibilityLabel="Price per unit"
                      className="h-auto flex-1 border-0 bg-transparent px-0 font-grotesk dark:bg-transparent"
                    />
                  </View>
                )}
              />
            </View>
            {computed[index] ? (
              <View className="flex-row items-center justify-between px-1">
                <Text className="text-sm text-muted-foreground">
                  {items[index]?.quantity || '0'} ×{' '}
                  {formatMoney({ amount: Number(items[index]?.unit_price || 0), hidden: false })}
                </Text>
                <Text className="font-grotesk-semibold">
                  {formatMoney({ amount: Number(computed[index]), hidden: false })}
                </Text>
              </View>
            ) : null}
            <FieldError message={rowErrors?.name?.message} />
            <FieldError message={rowErrors?.quantity?.message} />
            <FieldError message={rowErrors?.unit?.message} />
            <FieldError message={rowErrors?.unit_price?.message} />
          </View>
        );
      })}
      <View className="flex-row flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={full}
          onPress={() => append(emptyItem(), { shouldFocus: false })}>
          <HugeIcon icon={ICONS.Add} size={16} />
          <Text>Add item</Text>
        </Button>
        {lineCount > 0 ? (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={full}
              onPress={() => append(rateLine({ kind: 'TAX' }), { shouldFocus: false })}>
              <HugeIcon icon={ICONS.Add} size={16} />
              <Text>Tax</Text>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={full}
              onPress={() => append(rateLine({ kind: 'SERVICE' }), { shouldFocus: false })}>
              <HugeIcon icon={ICONS.Add} size={16} />
              <Text>Service</Text>
            </Button>
          </>
        ) : null}
      </View>
    </View>
  );
};
