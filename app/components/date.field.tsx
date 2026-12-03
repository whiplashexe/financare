import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Calendar03Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useColorScheme } from 'nativewind';
import { useState } from 'react';
import { Control, FieldValues, Path, useController } from 'react-hook-form';
import { Platform, Pressable, View } from 'react-native';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  minimumDate?: Date;
  clearable?: boolean;
  placeholder?: string;
};

const format = ({ value }: { value: Date }) =>
  value.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const DateField = <T extends FieldValues>({
  control,
  name,
  label,
  minimumDate,
  clearable = false,
  placeholder = 'Choose a date',
}: Props<T>) => {
  const { field, fieldState } = useController({ control, name });
  const { colorScheme } = useColorScheme();
  const [open, setOpen] = useState(false);
  const value = (field.value as Date | null) ?? null;

  const onPick = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type !== 'set' || !picked) return;
    const next = new Date(picked);
    next.setHours(12, 0, 0, 0);
    field.onChange(next);
  };

  return (
    <View className="gap-3">
      <Label className="font-grotesk-bold">{label}</Label>
      <View className="flex-row gap-2">
        <Pressable
          onPress={() => setOpen((current) => !current)}
          accessibilityLabel={label}
          className={cn(
            'h-10 flex-1 flex-row items-center gap-2 rounded-full border border-input px-3',
            open && 'border-primary',
            fieldState.error && 'border-destructive'
          )}>
          <HugeIcon icon={Calendar03Icon} size={16} className="text-muted-foreground" />
          <Text className={cn('font-grotesk', !value && 'text-muted-foreground')}>
            {value ? format({ value }) : placeholder}
          </Text>
        </Pressable>
        {clearable && value ? (
          <Button
            size="icon"
            variant="ghost"
            accessibilityLabel={`Clear ${label}`}
            onPress={() => {
              setOpen(false);
              field.onChange(null);
            }}>
            <HugeIcon icon={Cancel01Icon} size={18} />
          </Button>
        ) : null}
      </View>
      {open ? (
        Platform.OS === 'ios' ? (
          <View className="gap-2 rounded-3xl border border-border bg-card p-3">
            <DateTimePicker
              value={value ?? minimumDate ?? new Date()}
              mode="date"
              display="inline"
              minimumDate={minimumDate}
              themeVariant={colorScheme === 'dark' ? 'dark' : 'light'}
              locale="en-GB"
              onChange={onPick}
            />
            <Button size="sm" variant="secondary" onPress={() => setOpen(false)}>
              <Text>Done</Text>
            </Button>
          </View>
        ) : (
          <DateTimePicker
            value={value ?? minimumDate ?? new Date()}
            mode="date"
            minimumDate={minimumDate}
            onChange={onPick}
          />
        )
      ) : null}
      {fieldState.error ? (
        <Text className="text-sm text-destructive">{fieldState.error.message}</Text>
      ) : null}
    </View>
  );
};
