import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';

export type ChipOption = { value: string; label: string };

type Props = {
  label: string;
  options: ChipOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  allowClear?: boolean;
};

export const ChipGroup = ({ label, options, value, onChange, error, allowClear }: Props) => (
  <View className="gap-3">
    <Label className="font-grotesk-bold">{label}</Label>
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
