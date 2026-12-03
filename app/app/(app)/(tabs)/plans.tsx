import { OneTimeCard, RecurringCard } from '@/components/plan.cards';
import { useTabBarSpace } from '@/components/tabs';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import { useAuth } from '@/lib/auth/auth.context';
import { dayKeyOf } from '@/lib/day';
import { useOneTimePlans, useRecurringPlans } from '@/lib/hooks/use.plans';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Tab = 'recurring' | 'one-time';

const PlansScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const space = useTabBarSpace();
  const [tab, setTab] = useState<Tab>('recurring');
  const recurring = useRecurringPlans();
  const oneTime = useOneTimePlans();
  const hidden = user?.preferences.hide_balance ?? false;
  const today = dayKeyOf({ date: new Date(), timeZone: user?.timezone });

  const active = tab === 'recurring' ? recurring : oneTime;
  const items = (tab === 'recurring' ? recurring.data : oneTime.data) ?? [];

  const refresh = () => {
    recurring.refetch();
    oneTime.refetch();
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="h-14 flex-row items-center justify-between px-6">
          <Text className="font-grotesk-bold text-2xl">Plans</Text>
          <Button
            size="sm"
            onPress={() => router.push({ pathname: '/plan-form', params: { kind: tab } })}>
            <HugeIcon icon={ICONS.Plus} />
            <Text>Plan</Text>
          </Button>
        </View>
        <View className="flex-row gap-2 px-6 pb-2 pt-2">
          <Button
            className="flex-1"
            variant={tab === 'recurring' ? 'default' : 'outline'}
            onPress={() => setTab('recurring')}>
            <Text>Recurring</Text>
          </Button>
          <Button
            className="flex-1"
            variant={tab === 'one-time' ? 'default' : 'outline'}
            onPress={() => setTab('one-time')}>
            <Text>One-time</Text>
          </Button>
        </View>
        <ScrollView
          refreshControl={<RefreshControl refreshing={active.isRefetching} onRefresh={refresh} />}
          contentContainerStyle={{ padding: 24, gap: 12, paddingBottom: space }}>
          {active.isPending ? (
            <ActivityIndicator />
          ) : active.error && !active.data ? (
            <View className="items-center gap-3 rounded-3xl border border-border p-5">
              <Text className="text-muted-foreground">Failed to load plans</Text>
              <Button size="sm" variant="outline" onPress={() => active.refetch()}>
                <Text>Try again</Text>
              </Button>
            </View>
          ) : items.length === 0 ? (
            <View className="items-center gap-1 rounded-3xl border border-dashed border-border p-6">
              <Text className="font-grotesk-semibold">
                {tab === 'recurring' ? 'No recurring plans yet' : 'No one-time plans yet'}
              </Text>
              <Text className="text-center text-sm text-muted-foreground">
                {tab === 'recurring'
                  ? 'Add rent, subscriptions, or salary to get reminded on time'
                  : 'Plan a big expense and see if your funds are ready'}
              </Text>
            </View>
          ) : tab === 'recurring' ? (
            recurring.data?.map((plan) => (
              <RecurringCard
                key={plan.id}
                plan={plan}
                today={today}
                hidden={hidden}
                onPress={() =>
                  router.push({
                    pathname: '/plan-detail',
                    params: { id: plan.id, kind: 'recurring' },
                  })
                }
              />
            ))
          ) : (
            oneTime.data?.map((plan) => (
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
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default PlansScreen;
