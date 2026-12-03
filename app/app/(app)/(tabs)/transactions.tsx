import { DateStrip } from '@/components/date.strip';
import { useTabBarSpace } from '@/components/tabs';
import { TransactionTimeline } from '@/components/transaction.timeline';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { OneTimeCard, RecurringCard } from '@/components/plan.cards';
import { plansByDay } from '@/lib/plan.projection';
import { useAuth } from '@/lib/auth/auth.context';
import { buildDays, dayKeyOf, dayTitle } from '@/lib/day';
import { formatMoney } from '@/lib/format';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import { useOneTimePlans, useRecurringPlans } from '@/lib/hooks/use.plans';
import { useTransactions } from '@/lib/hooks/use.transactions';
import { ICONS } from '@/constants/icon.constant';
import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { Link, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const PAST = 180;
const FUTURE = 30;

const TransactionsScreen = () => {
  const { user } = useAuth();
  const timeZone = user?.timezone;
  const hidden = user?.preferences.hide_balance ?? false;
  const space = useTabBarSpace();
  const router = useRouter();
  const accounts = useAccounts();
  const recurringPlans = useRecurringPlans();
  const oneTimePlans = useOneTimePlans();
  const categories = useCategories();

  const today = dayKeyOf({ date: new Date(), timeZone });
  const days = useMemo(() => buildDays({ today, past: PAST, future: FUTURE }), [today]);
  const [selected, setSelected] = useState(today);
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const planMap = useMemo(
    () =>
      plansByDay({
        recurring: recurringPlans.data ?? [],
        oneTime: oneTimePlans.data ?? [],
        from: today,
        to: days[days.length - 1].key,
      }),
    [recurringPlans.data, oneTimePlans.data, today, days]
  );
  const marked = useMemo(() => new Set(planMap.keys()), [planMap]);
  const dayPlans = planMap.get(selected);
  const isFuture = selected > today;
  const planCount = (dayPlans?.recurring.length ?? 0) + (dayPlans?.oneTime.length ?? 0);

  const isSearch = searching && query.length > 0;
  const result = useTransactions({
    enabled: isSearch || !isFuture,
    filter: isSearch ? { q: query, limit: 50 } : { from: selected, to: selected },
  });
  const transactions = result.data ?? [];

  const month = days.find((day) => day.key === selected)?.month ?? '';
  const income = transactions
    .filter((item) => item.type === 'INCOME')
    .reduce((sum, item) => sum + item.amount, 0);
  const outcome = transactions
    .filter((item) => item.type === 'OUTCOME')
    .reduce((sum, item) => sum + item.amount, 0);

  const closeSearch = () => {
    setSearching(false);
    setText('');
    setQuery('');
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="h-14 flex-row items-center justify-between gap-2 px-6">
          {searching ? (
            <>
              <Input
                autoFocus
                value={text}
                onChangeText={setText}
                placeholder="Search name, note, or item"
                returnKeyType="search"
                accessibilityLabel="Search transactions"
                className="flex-1"
              />
              <Button
                size="icon"
                variant="ghost"
                onPress={closeSearch}
                accessibilityLabel="Close search">
                <HugeIcon icon={Cancel01Icon} />
              </Button>
            </>
          ) : (
            <>
              <Text className="font-grotesk-bold text-2xl">Transactions</Text>
              <Button
                size="icon"
                variant="ghost"
                onPress={() => setSearching(true)}
                accessibilityLabel="Search">
                <HugeIcon icon={Search01Icon} />
              </Button>
            </>
          )}
        </View>

        {isSearch ? null : (
          <View className="gap-3 pb-2 pt-2">
            <Text className="px-6 font-grotesk-medium text-muted-foreground">{month}</Text>
            <DateStrip
              days={days}
              selected={selected}
              today={today}
              marked={marked}
              onSelect={setSelected}
            />
          </View>
        )}

        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={result.isRefetching}
              onRefresh={() => {
                result.refetch();
              }}
            />
          }
          contentContainerStyle={{ paddingTop: 16, gap: 16, paddingBottom: space }}>
          <View className="flex-row items-center justify-between gap-3 px-6">
            <View className="flex-1 gap-1">
              <Text className="font-grotesk-bold text-xl">
                {isSearch ? `Results for "${query}"` : dayTitle({ key: selected, today })}
              </Text>
              {isSearch || transactions.length === 0 ? null : (
                <Text className="text-sm text-muted-foreground">
                  {`In ${formatMoney({ amount: income, hidden })} · Out ${formatMoney({ amount: outcome, hidden })}`}
                </Text>
              )}
            </View>
            {isSearch ? null : isFuture ? (
              <Button
                size="sm"
                accessibilityLabel="Add plan on this date"
                onPress={() =>
                  router.push({
                    pathname: '/plan-form',
                    params: { kind: 'one-time', date: selected },
                  })
                }>
                <HugeIcon icon={ICONS.Plus} />
                <Text>Plan</Text>
              </Button>
            ) : (
              <Link asChild href={{ pathname: '/new-transaction', params: { date: selected } }}>
                <Button size="sm" accessibilityLabel="Add transaction on this date">
                  <HugeIcon icon={ICONS.Plus} />
                  <Text>Add</Text>
                </Button>
              </Link>
            )}
          </View>

          {isSearch || planCount === 0 ? null : (
            <View className="gap-3 px-6">
              <Text className="font-grotesk-semibold text-muted-foreground">Plans</Text>
              {dayPlans?.recurring.map((plan) => (
                <RecurringCard
                  key={plan.id}
                  plan={plan}
                  today={today}
                  hidden={hidden}
                  dueKey={selected}
                  onPress={() =>
                    router.push({
                      pathname: '/plan-detail',
                      params: { id: plan.id, kind: 'recurring' },
                    })
                  }
                />
              ))}
              {dayPlans?.oneTime.map((plan) => (
                <OneTimeCard
                  key={plan.id}
                  plan={plan}
                  today={today}
                  hidden={hidden}
                  onPress={() =>
                    router.push({
                      pathname: '/plan-detail',
                      params: { id: plan.id, kind: 'one-time' },
                    })
                  }
                />
              ))}
            </View>
          )}

          {isFuture && !isSearch ? (
            planCount === 0 ? (
              <View className="mx-6 items-center gap-1 rounded-3xl border border-dashed border-border p-6">
                <Text className="font-grotesk-semibold">Nothing planned</Text>
                <Text className="text-center text-sm text-muted-foreground">
                  Add a plan to prepare for this day
                </Text>
              </View>
            ) : null
          ) : result.isPending ? (
            <ActivityIndicator />
          ) : result.error && !result.data ? (
            <View className="mx-6 items-center gap-3 rounded-3xl border border-border p-5">
              <Text className="text-muted-foreground">Failed to load transactions</Text>
              <Button size="sm" variant="outline" onPress={() => result.refetch()}>
                <Text>Try again</Text>
              </Button>
            </View>
          ) : transactions.length === 0 ? (
            <View className="mx-6 items-center gap-1 rounded-3xl border border-dashed border-border p-6">
              <Text className="font-grotesk-semibold">
                {isSearch ? 'No matching transactions' : 'No transactions on this day'}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {isSearch ? 'Try another keyword' : 'Pick another date or add a transaction'}
              </Text>
            </View>
          ) : (
            <TransactionTimeline
              transactions={transactions}
              accounts={accounts.data?.accounts ?? []}
              categories={categories.data ?? []}
              hidden={hidden}
              timeZone={timeZone}
              showDate={isSearch}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default TransactionsScreen;
