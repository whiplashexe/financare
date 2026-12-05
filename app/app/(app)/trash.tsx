import { AMOUNT_CLASS, signedAmount } from '@/components/dashboard/recent.transactions';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import { ApiError } from '@/lib/api/error';
import type { TrashedTransaction } from '@/lib/api/transactions';
import { useAuth } from '@/lib/auth/auth.context';
import { usePurgeTransaction, useRestoreTransaction, useTrash } from '@/lib/hooks/use.transactions';
import { cn } from '@/lib/utils';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DAY_MS = 24 * 60 * 60 * 1000;

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong');

const daysLeft = ({ transaction }: { transaction: TrashedTransaction }) =>
  Math.max(
    Math.ceil((new Date(transaction.permanent_delete_at).getTime() - Date.now()) / DAY_MS),
    0
  );

const leftLabel = ({ days }: { days: number }) => {
  if (days === 0) return 'Deleted today';
  return `Deleted in ${days} ${days === 1 ? 'day' : 'days'}`;
};

const formatDeleted = ({ value, timeZone }: { value: string; timeZone?: string }) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short' }).format(
    new Date(value)
  );

const TrashScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const trash = useTrash();
  const restore = useRestoreTransaction();
  const purge = usePurgeTransaction();
  const [busyId, setBusyId] = useState<string | null>(null);
  const hidden = user?.preferences.hide_balance ?? false;
  const items = trash.data ?? [];

  const onRestore = async ({ transaction }: { transaction: TrashedTransaction }) => {
    setBusyId(transaction.id);
    try {
      await restore.mutateAsync({ id: transaction.id });
    } catch (e) {
      Alert.alert('Could not restore', errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const onPurge = ({ transaction }: { transaction: TrashedTransaction }) =>
    Alert.alert(
      'Delete permanently?',
      `"${transaction.name}" and its photos will be removed for good. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyId(transaction.id);
            try {
              await purge.mutateAsync({ id: transaction.id });
            } catch (e) {
              Alert.alert('Could not delete', errorMessage(e));
            } finally {
              setBusyId(null);
            }
          },
        },
      ]
    );

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View className="flex-row items-center gap-2 px-6 pb-2 pt-4">
          <Pressable hitSlop={8} onPress={() => router.back()} accessibilityLabel="Back">
            <HugeIcon icon={ICONS.Arrow.Left} size={24} />
          </Pressable>
          <Text className="font-grotesk-bold text-2xl">Trash</Text>
        </View>
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={trash.isRefetching}
              onRefresh={() => {
                trash.refetch();
              }}
            />
          }
          contentContainerStyle={{ padding: 24, gap: 12, paddingBottom: 48 }}>
          <Text className="text-sm text-muted-foreground">
            Deleted transactions stay here for 30 days, then are removed for good.
          </Text>
          {trash.isPending ? (
            <ActivityIndicator />
          ) : trash.error && !trash.data ? (
            <View className="items-center gap-3 rounded-3xl border border-border p-5">
              <Text className="text-muted-foreground">Failed to load trash</Text>
              <Button size="sm" variant="outline" onPress={() => trash.refetch()}>
                <Text>Try again</Text>
              </Button>
            </View>
          ) : items.length === 0 ? (
            <View className="items-center gap-1 rounded-3xl border border-dashed border-border p-6">
              <Text className="font-grotesk-semibold">Trash is empty</Text>
              <Text className="text-center text-sm text-muted-foreground">
                Transactions you delete will show up here
              </Text>
            </View>
          ) : (
            items.map((transaction) => {
              const days = daysLeft({ transaction });
              const busy = busyId === transaction.id;
              return (
                <View
                  key={transaction.id}
                  className="gap-3 rounded-3xl border border-border bg-card p-4">
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1 gap-0.5">
                      <Text className="font-grotesk-semibold" numberOfLines={1}>
                        {transaction.name}
                      </Text>
                      <Text className="text-xs text-muted-foreground">
                        Removed{' '}
                        {formatDeleted({ value: transaction.deleted_at, timeZone: user?.timezone })}
                        {' · '}
                        <Text className={cn('text-xs', days <= 3 && 'text-destructive')}>
                          {leftLabel({ days })}
                        </Text>
                      </Text>
                    </View>
                    <Text
                      className={cn('font-grotesk-bold', AMOUNT_CLASS[transaction.type])}
                      numberOfLines={1}>
                      {signedAmount({ transaction, hidden })}
                    </Text>
                  </View>
                  <View className="flex-row gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={busy}
                      onPress={() => onRestore({ transaction })}>
                      <Text>{busy ? 'Working...' : 'Restore'}</Text>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      disabled={busy}
                      onPress={() => onPurge({ transaction })}>
                      <Text className="text-destructive">Delete forever</Text>
                    </Button>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default TrashScreen;
