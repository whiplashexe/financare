import { CategoryBreakdown } from '@/components/reports/category.breakdown';
import { PeriodPicker, type CustomValues } from '@/components/reports/period.picker';
import { SummaryCards } from '@/components/reports/summary.cards';
import { TrendChart } from '@/components/reports/trend.chart';
import { useTabBarSpace } from '@/components/tabs';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth/auth.context';
import { dayKeyOf } from '@/lib/day';
import { useAccountFlow, useMonthlyTrend, useOutcomeByCategory } from '@/lib/hooks/use.reports';
import { previousRange, rangeOf, type PeriodKind } from '@/lib/period';
import { dateToKey, keyToDate } from '@/lib/plan.schema';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const sum = ({
  rows,
  field,
}: {
  rows: { income: number; outcome: number }[];
  field: 'income' | 'outcome';
}) => rows.reduce((total, row) => total + row[field], 0);

const ReportsScreen = () => {
  const { user } = useAuth();
  const space = useTabBarSpace();
  const { width } = useWindowDimensions();
  const hidden = user?.preferences.hide_balance ?? false;
  const today = dayKeyOf({ date: new Date(), timeZone: user?.timezone });
  const [kind, setKind] = useState<PeriodKind>('this');
  const [months, setMonths] = useState(6);

  const { control } = useForm<CustomValues>({
    defaultValues: {
      from: keyToDate({ key: `${today.slice(0, 8)}01` }),
      to: keyToDate({ key: today }),
    },
  });
  const custom = useWatch({ control });
  const customFrom = custom.from ? dateToKey({ date: custom.from }) : today;
  const customTo = custom.to ? dateToKey({ date: custom.to }) : today;
  const customValid = customFrom <= customTo;

  const range = useMemo(
    () => rangeOf({ kind, today, custom: { from: customFrom, to: customTo } }),
    [kind, today, customFrom, customTo]
  );
  const previous = useMemo(() => previousRange({ range }), [range]);
  const enabled = kind !== 'custom' || customValid;

  const flow = useAccountFlow({ range, enabled });
  const before = useAccountFlow({ range: previous, enabled });
  const categories = useOutcomeByCategory({ range });
  const trend = useMonthlyTrend({ months });

  const income = sum({ rows: flow.data ?? [], field: 'income' });
  const outcome = sum({ rows: flow.data ?? [], field: 'outcome' });
  const previousIncome = sum({ rows: before.data ?? [], field: 'income' });
  const previousOutcome = sum({ rows: before.data ?? [], field: 'outcome' });
  const refreshing = flow.isRefetching || categories.isRefetching || trend.isRefetching;

  const refresh = () => {
    flow.refetch();
    before.refetch();
    categories.refetch();
    trend.refetch();
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          contentContainerStyle={{ paddingVertical: 24, gap: 24, paddingBottom: space }}>
          <View className="gap-4 px-6">
            <Text className="font-grotesk-bold text-2xl">Statistics</Text>
            <PeriodPicker kind={kind} onChange={setKind} control={control} />
            {!customValid && kind === 'custom' ? (
              <Text className="text-sm text-destructive">
                Start date must not be after end date
              </Text>
            ) : null}
          </View>

          <View className="gap-3 px-6">
            <Text className="font-grotesk-semibold text-lg">Summary</Text>
            {flow.isLoading ? (
              <ActivityIndicator />
            ) : (
              <SummaryCards
                income={income}
                outcome={outcome}
                previousIncome={previousIncome}
                previousOutcome={previousOutcome}
                hidden={hidden}
              />
            )}
          </View>

          <View className="gap-3 px-6">
            <Text className="font-grotesk-semibold text-lg">Outcome by category</Text>
            {categories.isLoading ? (
              <ActivityIndicator />
            ) : (
              <CategoryBreakdown items={categories.data ?? []} total={outcome} hidden={hidden} />
            )}
          </View>

          <View className="gap-3 px-6">
            <Text className="font-grotesk-semibold text-lg">Monthly trend</Text>
            {trend.isLoading ? (
              <ActivityIndicator />
            ) : (
              <TrendChart
                data={trend.data ?? []}
                months={months}
                onMonths={setMonths}
                hidden={hidden}
                width={width - 48 - 40 - 44}
              />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default ReportsScreen;
