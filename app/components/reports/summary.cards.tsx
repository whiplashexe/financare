import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { percentChange } from '@/lib/period';
import { cn } from '@/lib/utils';
import { View } from 'react-native';

type CardProps = {
  label: string;
  amount: number;
  previous: number;
  hidden: boolean;
  good: 'up' | 'down';
  className?: string;
};

const Delta = ({
  current,
  previous,
  good,
}: {
  current: number;
  previous: number;
  good: 'up' | 'down';
}) => {
  const change = percentChange({ current, previous });
  if (change === null) return <Text className="text-xs text-muted-foreground">No prior data</Text>;
  if (change === 0) return <Text className="text-xs text-muted-foreground">Same as before</Text>;
  const up = change > 0;
  const positive = up === (good === 'up');
  return (
    <Text
      className={cn(
        'text-xs',
        positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
      )}>
      {up ? '▲' : '▼'} {Math.abs(change)}% vs previous
    </Text>
  );
};

const Card = ({ label, amount, previous, hidden, good, className }: CardProps) => (
  <View className="min-w-0 flex-1 gap-1 rounded-2xl border border-border bg-card p-4">
    <Text className="text-sm text-muted-foreground" numberOfLines={1}>
      {label}
    </Text>
    <Text
      className={cn('font-grotesk-bold text-base', className)}
      numberOfLines={1}
      adjustsFontSizeToFit>
      {formatMoney({ amount, hidden })}
    </Text>
    <Delta current={amount} previous={previous} good={good} />
  </View>
);

type Props = {
  income: number;
  outcome: number;
  previousIncome: number;
  previousOutcome: number;
  hidden: boolean;
};

export const SummaryCards = ({
  income,
  outcome,
  previousIncome,
  previousOutcome,
  hidden,
}: Props) => (
  <View className="gap-3">
    <View className="flex-row gap-3">
      <Card
        label="Income"
        amount={income}
        previous={previousIncome}
        hidden={hidden}
        good="up"
        className="text-emerald-600 dark:text-emerald-400"
      />
      <Card
        label="Outcome"
        amount={outcome}
        previous={previousOutcome}
        hidden={hidden}
        good="down"
        className="text-rose-600 dark:text-rose-400"
      />
    </View>
    <Card
      label="Net"
      amount={income - outcome}
      previous={previousIncome - previousOutcome}
      hidden={hidden}
      good="up"
    />
  </View>
);
