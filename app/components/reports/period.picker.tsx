import { DateField } from '@/components/date.field';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { PeriodKind } from '@/lib/period';
import type { Control } from 'react-hook-form';
import { View } from 'react-native';

export type CustomValues = { from: Date; to: Date };

const OPTIONS: { value: PeriodKind; label: string }[] = [
  { value: 'this', label: 'This month' },
  { value: 'last', label: 'Last month' },
  { value: 'three', label: '3 months' },
  { value: 'custom', label: 'Custom' },
];

type Props = {
  kind: PeriodKind;
  onChange: (kind: PeriodKind) => void;
  control: Control<CustomValues>;
};

export const PeriodPicker = ({ kind, onChange, control }: Props) => (
  <View className="gap-4">
    <View className="flex-row flex-wrap gap-2">
      {OPTIONS.map((option) => (
        <Button
          key={option.value}
          size="sm"
          variant={option.value === kind ? 'default' : 'outline'}
          onPress={() => onChange(option.value)}>
          <Text>{option.label}</Text>
        </Button>
      ))}
    </View>
    {kind === 'custom' ? (
      <View className="gap-4">
        <DateField control={control} name="from" label="From" />
        <DateField control={control} name="to" label="To" />
      </View>
    ) : null}
  </View>
);
