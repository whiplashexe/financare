import { AMOUNT_CLASS, signedAmount } from '@/components/dashboard/recent.transactions';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '@/constants/category.constant';
import type { Account } from '@/lib/api/accounts';
import type { Category } from '@/lib/api/categories';
import type { TransactionSummary } from '@/lib/api/transactions';
import { cn } from '@/lib/utils';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

const formatTime = ({ value, timeZone }: { value: string; timeZone?: string }) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));

const formatDate = ({ value, timeZone }: { value: string; timeZone?: string }) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short' }).format(
    new Date(value)
  );

type Props = {
  transactions: TransactionSummary[];
  accounts: Account[];
  categories: Category[];
  hidden: boolean;
  timeZone?: string;
  showDate?: boolean;
};

export const TransactionTimeline = ({
  transactions,
  accounts,
  categories,
  hidden,
  timeZone,
  showDate = false,
}: Props) => {
  const router = useRouter();
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const accountName = (id: string | null) => (id ? (accountNames.get(id) ?? 'Archived') : '-');

  return (
    <View className="px-6">
      {transactions.map((transaction, index) => {
        const category = transaction.category_id
          ? categoryById.get(transaction.category_id)
          : undefined;
        const icon =
          transaction.type === 'TRANSFER'
            ? TYPE_FALLBACK_ICON.TRANSFER
            : (category?.icon && CATEGORY_ICON[category.icon]) ||
              TYPE_FALLBACK_ICON[transaction.type];
        const where =
          transaction.type === 'TRANSFER'
            ? `${accountName(transaction.account_id)} → ${accountName(transaction.to_account_id)}`
            : accountName(transaction.account_id);
        const last = index === transactions.length - 1;

        return (
          <View key={transaction.id} className="flex-row gap-3">
            <View className="w-12 items-end pt-4">
              <Text className="font-grotesk-semibold text-sm">
                {formatTime({ value: transaction.date, timeZone })}
              </Text>
              {showDate ? (
                <Text className="text-xs text-muted-foreground">
                  {formatDate({ value: transaction.date, timeZone })}
                </Text>
              ) : null}
            </View>
            <View className="items-center">
              <View className="mt-5 h-2.5 w-2.5 rounded-full bg-primary" />
              {!last ? <View className="w-px flex-1 bg-border" /> : null}
            </View>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/transaction-detail', params: { id: transaction.id } })
              }
              accessibilityRole="button"
              accessibilityLabel={transaction.name}
              className={cn(
                'mb-3 flex-1 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3 active:bg-accent'
              )}>
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-muted">
                <HugeIcon icon={icon} size={20} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="font-grotesk-semibold" numberOfLines={1}>
                  {transaction.name}
                </Text>
                <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                  {where}
                </Text>
              </View>
              <Text
                className={cn('font-grotesk-bold', AMOUNT_CLASS[transaction.type])}
                numberOfLines={1}>
                {signedAmount({ transaction, hidden })}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};
