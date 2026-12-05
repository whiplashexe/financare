import { Text } from '@/components/ui/text';
import { toSlices } from '@/lib/chart';
import type { CategoryOutcome } from '@/lib/api/reports';
import { formatMoney } from '@/lib/format';
import { THEME } from '@/lib/theme';
import { useColorScheme } from 'nativewind';
import { useMemo } from 'react';
import { View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

type Props = {
  items: CategoryOutcome[];
  total: number;
  hidden: boolean;
};

export const CategoryBreakdown = ({ items, total, hidden }: Props) => {
  const { colorScheme } = useColorScheme();
  const palette = THEME[colorScheme ?? 'light'];
  const slices = useMemo(() => toSlices({ items }), [items]);

  if (slices.length === 0) {
    return (
      <View className="items-center rounded-3xl border border-border bg-card p-6">
        <Text className="text-muted-foreground">No outcome in this period</Text>
      </View>
    );
  }

  return (
    <View className="gap-5 rounded-3xl border border-border bg-card p-5">
      <View className="items-center">
        <PieChart
          donut
          radius={95}
          innerRadius={62}
          innerCircleColor={palette.card}
          data={slices.map((slice) => ({ value: slice.total, color: slice.color }))}
          centerLabelComponent={() => (
            <View className="items-center">
              <Text className="text-xs text-muted-foreground">Outcome</Text>
              <Text className="font-grotesk-bold text-sm" numberOfLines={1}>
                {formatMoney({ amount: total, hidden })}
              </Text>
            </View>
          )}
        />
      </View>
      <View className="gap-3">
        {slices.map((slice) => (
          <View key={slice.key} className="flex-row items-center gap-3">
            <View className="h-3 w-3 rounded-full" style={{ backgroundColor: slice.color }} />
            <Text className="flex-1" numberOfLines={1}>
              {slice.name}
            </Text>
            <Text className="text-sm text-muted-foreground">{slice.percent}%</Text>
            <Text className="min-w-24 text-right font-grotesk-semibold">
              {formatMoney({ amount: slice.total, hidden })}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};
