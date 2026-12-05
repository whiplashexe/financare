import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Clock01Icon } from '@hugeicons/core-free-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useColorScheme } from 'nativewind';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

const pad = (value: number) => String(value).padStart(2, '0');

const toDate = ({ value }: { value: string }) => {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const toValue = ({ date }: { date: Date }) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export const TimeField = ({ label, value, onChange }: Props) => {
  const { colorScheme } = useColorScheme();
  const [open, setOpen] = useState(false);

  const onPick = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type !== 'set' || !picked) return;
    onChange(toValue({ date: picked }));
  };

  return (
    <View className="gap-3">
      <Label className="font-grotesk-bold">{label}</Label>
      <Pressable
        onPress={() => setOpen((current) => !current)}
        accessibilityLabel={label}
        className={cn(
          'h-10 flex-row items-center gap-2 rounded-full border border-input px-3',
          open && 'border-primary'
        )}>
        <HugeIcon icon={Clock01Icon} size={16} className="text-muted-foreground" />
        <Text className="font-grotesk">{value}</Text>
      </Pressable>
      {open ? (
        Platform.OS === 'ios' ? (
          <View className="gap-2 rounded-3xl border border-border bg-card p-3">
            <DateTimePicker
              value={toDate({ value })}
              mode="time"
              display="spinner"
              is24Hour
              themeVariant={colorScheme === 'dark' ? 'dark' : 'light'}
              locale="en-GB"
              onChange={onPick}
            />
            <Button size="sm" variant="secondary" onPress={() => setOpen(false)}>
              <Text>Done</Text>
            </Button>
          </View>
        ) : (
          <DateTimePicker value={toDate({ value })} mode="time" is24Hour onChange={onPick} />
        )
      ) : null}
    </View>
  );
};
