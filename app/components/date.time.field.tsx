import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Calendar03Icon, Clock01Icon } from '@hugeicons/core-free-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useColorScheme } from 'nativewind';
import { useState } from 'react';
import { Control, FieldValues, Path, useController } from 'react-hook-form';
import { Platform, Pressable, View } from 'react-native';

type Mode = 'date' | 'time';
type Preset = 'today' | 'yesterday' | 'custom';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const daysAgo = ({ days }: { days: number }) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const presetOf = ({ value }: { value: Date }): Preset => {
  if (sameDay(value, new Date())) return 'today';
  if (sameDay(value, daysAgo({ days: 1 }))) return 'yesterday';
  return 'custom';
};

const formatDate = ({ value }: { value: Date }) =>
  value.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const formatTime = ({ value }: { value: Date }) =>
  value.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });

const withDate = ({ base, date }: { base: Date; date: Date }) => {
  const next = new Date(base);
  next.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return next;
};

const withTime = ({ base, time }: { base: Date; time: Date }) => {
  const next = new Date(base);
  next.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return next;
};

const notFuture = ({ value }: { value: Date }) => {
  const now = new Date();
  return value > now ? now : value;
};

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'custom', label: 'Custom' },
];

export const DateTimeField = <T extends FieldValues>({ control, name, label }: Props<T>) => {
  const { field, fieldState } = useController({ control, name });
  const { colorScheme } = useColorScheme();
  const [picker, setPicker] = useState<Mode | null>(null);
  const [custom, setCustom] = useState(false);
  const value = field.value as Date;
  const preset = custom ? 'custom' : presetOf({ value });

  const choose = (next: Preset) => {
    if (next === 'today') {
      setCustom(false);
      setPicker(null);
      field.onChange(new Date());
      return;
    }
    if (next === 'yesterday') {
      setCustom(false);
      setPicker(null);
      field.onChange(daysAgo({ days: 1 }));
      return;
    }
    setCustom(true);
    setPicker('date');
  };

  const onPick = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setPicker(null);
    if (event.type !== 'set' || !picked || !picker) return;
    const next =
      picker === 'date'
        ? withDate({ base: value, date: picked })
        : withTime({ base: value, time: picked });
    field.onChange(picker === 'date' ? notFuture({ value: next }) : next);
  };

  const togglePicker = (mode: Mode) => setPicker((current) => (current === mode ? null : mode));

  return (
    <View className="gap-3">
      <Label className="font-grotesk-bold">{label}</Label>
      <View className="flex-row gap-2">
        {PRESETS.map((option) => (
          <Button
            key={option.value}
            size="sm"
            className="flex-1"
            variant={preset === option.value ? 'default' : 'outline'}
            onPress={() => choose(option.value)}>
            <Text>{option.label}</Text>
          </Button>
        ))}
      </View>
      <View className="flex-row gap-2">
        <Pressable
          onPress={() => togglePicker('date')}
          accessibilityLabel="Change date"
          className={cn(
            'h-10 flex-1 flex-row items-center gap-2 rounded-full border border-input px-3',
            picker === 'date' && 'border-primary'
          )}>
          <HugeIcon icon={Calendar03Icon} size={16} className="text-muted-foreground" />
          <Text className="font-grotesk">{formatDate({ value })}</Text>
        </Pressable>
        <Pressable
          onPress={() => togglePicker('time')}
          accessibilityLabel="Change time"
          className={cn(
            'h-10 w-28 flex-row items-center gap-2 rounded-full border border-input px-3',
            picker === 'time' && 'border-primary',
            fieldState.error && 'border-destructive'
          )}>
          <HugeIcon icon={Clock01Icon} size={16} className="text-muted-foreground" />
          <Text className="font-grotesk">{formatTime({ value })}</Text>
        </Pressable>
      </View>
      {picker ? (
        Platform.OS === 'ios' ? (
          <View className="gap-2 rounded-3xl border border-border bg-card p-3">
            <DateTimePicker
              value={value}
              mode={picker}
              display={picker === 'date' ? 'inline' : 'spinner'}
              maximumDate={picker === 'date' ? new Date() : undefined}
              themeVariant={colorScheme === 'dark' ? 'dark' : 'light'}
              locale="en-GB"
              onChange={onPick}
            />
            <Button size="sm" variant="secondary" onPress={() => setPicker(null)}>
              <Text>Done</Text>
            </Button>
          </View>
        ) : (
          <DateTimePicker
            value={value}
            mode={picker}
            is24Hour
            maximumDate={picker === 'date' ? new Date() : undefined}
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
