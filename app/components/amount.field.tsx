import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { toDigits, withDots } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import { View } from 'react-native';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
};

export const AmountField = <T extends FieldValues>({ control, name, label }: Props<T>) => (
  <Controller
    control={control}
    name={name}
    render={({ field, fieldState }) => (
      <View className="gap-3">
        <Label className="font-grotesk-bold">{label}</Label>
        <View
          className={cn(
            'h-10 flex-row items-center rounded-full border border-input px-3',
            fieldState.error && 'border-destructive'
          )}>
          <Text className="text-muted-foreground">Rp </Text>
          <Input
            value={withDots({ digits: String(field.value ?? '') })}
            onChangeText={(text) => field.onChange(toDigits({ text }))}
            onBlur={field.onBlur}
            placeholder="0"
            keyboardType="number-pad"
            accessibilityLabel={label}
            className="h-auto flex-1 border-0 bg-transparent px-0 font-grotesk dark:bg-transparent"
          />
        </View>
        {fieldState.error ? (
          <Text className="text-sm text-destructive">{fieldState.error.message}</Text>
        ) : null}
      </View>
    )}
  />
);
