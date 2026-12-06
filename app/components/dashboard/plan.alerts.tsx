import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import type { ActionKind, ActionNeeded, UpcomingReminder } from '@/lib/api/dashboard';
import { dueLabel } from '@/lib/day';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Alert02Icon, ArrowRight01Icon, Calendar03Icon } from '@hugeicons/core-free-icons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

const kindOf = ({ planType }: { planType: 'RECURRING' | 'ONE_TIME' }) =>
  planType === 'RECURRING' ? 'recurring' : 'one-time';

const ACTION_HINT: Record<ActionKind, ({ due, today }: { due: string; today: string }) => string> =
  {
    RECURRING_DUE: ({ due, today }) => dueLabel({ key: due, today }),
    ACCOUNT_CHANGE_NEEDED: () => 'Its account was archived, choose another',
    ONE_TIME_MISSED: () => 'Missed, reschedule or cancel it',
  };

type ActionProps = {
  items: ActionNeeded[];
  today: string;
};

export const ActionNeededList = ({ items, today }: ActionProps) => {
  const router = useRouter();
  if (items.length === 0) return null;

  return (
    <View className="gap-3 px-6">
      <View className="flex-row items-center gap-2">
        <HugeIcon icon={Alert02Icon} size={20} className="text-destructive" />
        <Text className="font-grotesk-bold text-xl">Needs your attention</Text>
      </View>
      <View className="overflow-hidden rounded-3xl border border-destructive/40 bg-card">
        {items.map((item, index) => (
          <Pressable
            key={`${item.kind}-${item.plan_id}`}
            onPress={() =>
              router.push({
                pathname: '/plan-detail',
                params: { id: item.plan_id, kind: kindOf({ planType: item.plan_type }) },
              })
            }
            className={cn(
              'flex-row items-center gap-3 px-4 py-3 active:bg-muted',
              index > 0 && 'border-t border-border'
            )}>
            <View className="flex-1 gap-0.5">
              <Text className="font-grotesk-semibold" numberOfLines={1}>
                {item.name}
              </Text>
              <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                {ACTION_HINT[item.kind]({ due: item.due, today })}
              </Text>
            </View>
            <HugeIcon icon={ArrowRight01Icon} size={16} className="text-muted-foreground" />
          </Pressable>
        ))}
      </View>
    </View>
  );
};

type UpcomingProps = {
  items: UpcomingReminder[];
  today: string;
  hidden: boolean;
};

export const UpcomingList = ({ items, today, hidden }: UpcomingProps) => {
  const router = useRouter();
  if (items.length === 0) return null;

  return (
    <View className="gap-3 px-6">
      <View className="flex-row items-center gap-2">
        <HugeIcon icon={Calendar03Icon} size={20} />
        <Text className="font-grotesk-bold text-xl">Coming up</Text>
      </View>
      <View className="overflow-hidden rounded-3xl border border-border bg-card">
        {items.map((item, index) => {
          const short = item.funding && !item.funding.sufficient ? item.funding.shortfall : 0;
          return (
            <Pressable
              key={`${item.plan_type}-${item.plan_id}`}
              onPress={() =>
                router.push({
                  pathname: '/plan-detail',
                  params: { id: item.plan_id, kind: kindOf({ planType: item.plan_type }) },
                })
              }
              className={cn(
                'flex-row items-center gap-3 px-4 py-3 active:bg-muted',
                index > 0 && 'border-t border-border'
              )}>
              <View className="flex-1 gap-0.5">
                <Text className="font-grotesk-semibold" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                  {dueLabel({ key: item.due, today })}
                </Text>
                {short > 0 ? (
                  <Text className="text-xs text-destructive" numberOfLines={1}>
                    Short by {formatMoney({ amount: short, hidden })}
                  </Text>
                ) : null}
              </View>
              <Text
                className={cn(
                  'font-grotesk-bold',
                  item.type === 'INCOME' && 'text-emerald-600 dark:text-emerald-400'
                )}
                numberOfLines={1}>
                {item.type === 'INCOME' ? '+' : '-'}
                {formatMoney({ amount: item.amount, hidden })}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
