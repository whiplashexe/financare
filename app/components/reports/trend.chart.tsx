import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import MONTH from '@/constants/month.constant';
import type { MonthlyTrend } from '@/lib/api/reports';
import { formatCompact } from '@/lib/period';
import { THEME } from '@/lib/theme';
import { useColorScheme } from 'nativewind';
import { useMemo } from 'react';
import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

const INCOME = 'hsl(160 84% 39%)';
const OUTCOME = 'hsl(347 77% 50%)';
const MONTH_OPTIONS = [6, 12];

type Props = {
  data: MonthlyTrend[];
  months: number;
  onMonths: (months: number) => void;
  hidden: boolean;
  width: number;
};

const Legend = ({ color, label }: { color: string; label: string }) => (
  <View className="flex-row items-center gap-2">
    <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
    <Text className="text-sm text-muted-foreground">{label}</Text>
  </View>
);

export const TrendChart = ({ data, months, onMonths, hidden, width }: Props) => {
  const { colorScheme } = useColorScheme();
  const palette = THEME[colorScheme ?? 'light'];

  const bars = useMemo(
    () =>
      data.flatMap((entry) => {
        const label = MONTH[Number(entry.month.split('-')[1]) - 1].slice(0, 3);
        return [
          {
            value: entry.income,
            label,
            frontColor: INCOME,
            spacing: 3,
            labelWidth: 36,
            labelTextStyle: { color: palette.mutedForeground, fontSize: 11 },
          },
          { value: entry.outcome, frontColor: OUTCOME, spacing: 18 },
        ];
      }),
    [data, palette.mutedForeground]
  );

  return (
    <View className="gap-4 rounded-3xl border border-border bg-card p-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row gap-4">
          <Legend color={INCOME} label="Income" />
          <Legend color={OUTCOME} label="Outcome" />
        </View>
        <View className="flex-row gap-2">
          {MONTH_OPTIONS.map((option) => (
            <Button
              key={option}
              size="sm"
              variant={option === months ? 'default' : 'outline'}
              onPress={() => onMonths(option)}>
              <Text>{option}M</Text>
            </Button>
          ))}
        </View>
      </View>
      <BarChart
        data={bars}
        width={width}
        height={180}
        barWidth={11}
        initialSpacing={6}
        endSpacing={6}
        noOfSections={4}
        barBorderTopLeftRadius={4}
        barBorderTopRightRadius={4}
        yAxisThickness={0}
        xAxisThickness={1}
        xAxisColor={palette.border}
        rulesColor={palette.border}
        yAxisLabelWidth={hidden ? 0 : 44}
        hideYAxisText={hidden}
        yAxisTextStyle={{ color: palette.mutedForeground, fontSize: 11 }}
        formatYLabel={(label: string) => formatCompact({ amount: Number(label) })}
        isAnimated
        disableScroll={false}
      />
    </View>
  );
};
