import { Text } from '@/components/ui/text';
import type { OneTimePlan, RecurringPlan } from '@/lib/api/plans';
import { dueLabel, formatDayKey } from '@/lib/day';
import { formatMoney } from '@/lib/format';
import { repeatLabel } from '@/lib/plan.schema';
import { cn } from '@/lib/utils';
import { Pressable, View } from 'react-native';

export const StatusBadge = ({
  label,
  tone,
}: {
  label: string;
  tone?: 'warn' | 'good' | 'mute';
}) => (
  <View
    className={cn(
      'rounded-full bg-muted px-2 py-0.5',
      tone === 'warn' && 'bg-amber-500/20',
      tone === 'good' && 'bg-emerald-500/20'
    )}>
    <Text className="font-grotesk-medium text-xs">{label}</Text>
  </View>
);

type RecurringProps = {
  plan: RecurringPlan;
  today: string;
  hidden: boolean;
  dueKey?: string;
  onPress: () => void;
};

export const RecurringCard = ({ plan, today, hidden, dueKey, onPress }: RecurringProps) => {
  const sign = plan.type === 'INCOME' ? '+' : '-';
  const due = dueKey ?? plan.next_due_date;
  const overdue = due && due < today;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={plan.name}
      className="gap-2 rounded-3xl border border-border bg-card p-4 active:bg-accent">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 flex-row items-center gap-2">
          <Text className="shrink font-grotesk-semibold" numberOfLines={1}>
            {plan.name}
          </Text>
          {plan.status !== 'ACTIVE' ? (
            <StatusBadge label={plan.status === 'PAUSED' ? 'Paused' : 'Ended'} />
          ) : null}
          {plan.needs_account_change ? <StatusBadge label="Change account" tone="warn" /> : null}
        </View>
        <Text
          className={cn(
            'font-grotesk-bold',
            plan.type === 'INCOME' && 'text-emerald-600 dark:text-emerald-400'
          )}>
          {sign}
          {formatMoney({ amount: plan.amount, hidden })}
        </Text>
      </View>
      <Text className="text-sm text-muted-foreground">
        {repeatLabel({ frequency: plan.frequency, interval: plan.interval })}
        {due ? ` · ${formatDayKey({ key: due })}` : ''}
      </Text>
      {due && plan.status === 'ACTIVE' ? (
        <Text
          className={cn(
            'font-grotesk-medium text-sm',
            overdue ? 'text-destructive' : 'text-muted-foreground'
          )}>
          {dueLabel({ key: due, today })}
        </Text>
      ) : null}
    </Pressable>
  );
};

const ONE_TIME_LABEL: Record<OneTimePlan['status'], string> = {
  PLANNED: 'Planned',
  DONE: 'Done',
  MISSED: 'Missed',
  CANCELLED: 'Cancelled',
};

type OneTimeProps = {
  plan: OneTimePlan;
  today: string;
  hidden: boolean;
  onPress: () => void;
};

export const OneTimeCard = ({ plan, today, hidden, onPress }: OneTimeProps) => {
  const open = plan.status === 'PLANNED' || plan.status === 'MISSED';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={plan.name}
      className="gap-2 rounded-3xl border border-border bg-card p-4 active:bg-accent">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 flex-row items-center gap-2">
          <Text className="shrink font-grotesk-semibold" numberOfLines={1}>
            {plan.name}
          </Text>
          <StatusBadge
            label={ONE_TIME_LABEL[plan.status]}
            tone={plan.status === 'MISSED' ? 'warn' : plan.status === 'DONE' ? 'good' : 'mute'}
          />
        </View>
        <Text className="font-grotesk-bold">
          {formatMoney({ amount: plan.target_amount, hidden })}
        </Text>
      </View>
      <Text className="text-sm text-muted-foreground">{formatDayKey({ key: plan.date })}</Text>
      {open ? (
        <View className="flex-row items-center justify-between">
          <Text className="font-grotesk-medium text-sm text-muted-foreground">
            {dueLabel({ key: plan.date, today })}
          </Text>
          {plan.funding ? (
            <Text
              className={cn(
                'font-grotesk-medium text-sm',
                plan.funding.sufficient
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-destructive'
              )}>
              {plan.funding.sufficient ? 'Funds sufficient' : 'Funds insufficient'}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
};
