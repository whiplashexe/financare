import { Text } from '@/components/ui/text';
import type { Day } from '@/lib/day';
import { cn } from '@/lib/utils';
import { FlatList, Pressable, View } from 'react-native';

const ITEM_WIDTH = 56;
const ITEM_GAP = 8;
const STRIDE = ITEM_WIDTH + ITEM_GAP;
const PADDING = 24;

type Props = {
  days: Day[];
  selected: string;
  today: string;
  marked?: Set<string>;
  onSelect: (key: string) => void;
};

export const DateStrip = ({ days, selected, today, marked, onSelect }: Props) => (
  <FlatList
    horizontal
    data={days}
    keyExtractor={(day) => day.key}
    showsHorizontalScrollIndicator={false}
    initialScrollIndex={Math.max(days.findIndex((day) => day.key === selected) - 3, 0)}
    getItemLayout={(_, index) => ({ length: STRIDE, offset: PADDING + STRIDE * index, index })}
    contentContainerStyle={{ paddingHorizontal: PADDING }}
    extraData={[selected, marked]}
    renderItem={({ item }) => {
      const active = item.key === selected;
      return (
        <Pressable
          onPress={() => onSelect(item.key)}
          accessibilityRole="button"
          accessibilityLabel={`${item.weekday} ${item.date}`}
          style={{ width: ITEM_WIDTH, marginRight: ITEM_GAP }}
          className={cn(
            'items-center gap-1 rounded-2xl border py-3',
            active ? 'border-primary bg-primary' : 'border-border bg-card',
            !active && item.key === today && 'border-foreground'
          )}>
          <Text
            className={cn('text-xs', active ? 'text-primary-foreground' : 'text-muted-foreground')}>
            {item.weekday}
          </Text>
          <Text
            className={cn(
              'font-grotesk-bold text-lg',
              active ? 'text-primary-foreground' : 'text-foreground'
            )}>
            {item.date}
          </Text>
          <View
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              marked?.has(item.key)
                ? active
                  ? 'bg-primary-foreground'
                  : 'bg-primary'
                : 'bg-transparent'
            )}
          />
        </Pressable>
      );
    }}
  />
);
