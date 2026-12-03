import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { offsetLabel } from '@/lib/plan.schema';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import { View } from 'react-native';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  options: number[];
};

export const OffsetChips = <T extends FieldValues>({ control, name, options }: Props<T>) => (
  <Controller
    control={control}
    name={name}
    render={({ field, fieldState }) => {
      const value = field.value as number[];
      const toggle = (offset: number) =>
        field.onChange(
          value.includes(offset) ? value.filter((item) => item !== offset) : [...value, offset]
        );
      return (
        <View className="gap-3">
          <Label className="font-grotesk-bold">Remind me</Label>
          <View className="flex-row flex-wrap gap-2">
            {options.map((offset) => (
              <Button
                key={offset}
                size="sm"
                variant={value.includes(offset) ? 'default' : 'outline'}
                onPress={() => toggle(offset)}>
                <Text>{offsetLabel({ offset })}</Text>
              </Button>
            ))}
          </View>
          {fieldState.error ? (
            <Text className="text-sm text-destructive">{fieldState.error.message}</Text>
          ) : null}
        </View>
      );
    }}
  />
);
