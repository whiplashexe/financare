import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import { ApiError } from '@/lib/api/error';
import type { Template } from '@/lib/api/templates';
import type { TransactionType } from '@/lib/api/transactions';
import { useAuth } from '@/lib/auth/auth.context';
import { formatMoney } from '@/lib/format';
import { useAccounts } from '@/lib/hooks/use.accounts';
import {
  newIdempotencyKey,
  useDeleteTemplate,
  useRecordTemplate,
  useTemplates,
} from '@/lib/hooks/use.templates';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TYPE_LABEL: Record<TransactionType, string> = {
  OUTCOME: 'Outcome',
  INCOME: 'Income',
  TRANSFER: 'Transfer',
};

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong');

const TemplatesScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const templates = useTemplates();
  const accounts = useAccounts();
  const remove = useDeleteTemplate();
  const record = useRecordTemplate();
  const hidden = user?.preferences.hide_balance ?? false;

  const accountName = (id: string | null) =>
    accounts.data?.accounts.find((account) => account.id === id)?.name;

  const describeAccounts = (template: Template) => {
    const from = accountName(template.account_id);
    if (template.type !== 'TRANSFER') return from;
    const to = accountName(template.to_account_id);
    return from && to ? `${from} → ${to}` : from;
  };

  const confirmDelete = (template: Template) =>
    Alert.alert(
      'Delete template',
      `Delete "${template.name}"? Transactions recorded from it are kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            remove.mutate(
              { id: template.id },
              { onError: (e) => Alert.alert('Failed', errorMessage(e)) }
            ),
        },
      ]
    );

  const recordNow = (template: Template) =>
    record.mutate(
      { id: template.id, idempotencyKey: newIdempotencyKey() },
      {
        onSuccess: (result) => {
          const negative = result.warnings.some((warning) => warning.code === 'NEGATIVE_BALANCE');
          Alert.alert(
            'Recorded',
            negative
              ? `"${template.transaction_name}" was recorded. The account balance is now below zero.`
              : `"${template.transaction_name}" was recorded.`
          );
        },
        onError: (e) => Alert.alert('Failed', errorMessage(e)),
      }
    );

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        <FlatList
          data={templates.data ?? []}
          keyExtractor={(item) => item.id}
          refreshing={templates.isRefetching}
          onRefresh={templates.refetch}
          contentContainerStyle={{ padding: 24, gap: 12 }}
          ListHeaderComponent={
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Pressable hitSlop={8} onPress={() => router.back()}>
                  <HugeIcon icon={ICONS.Arrow.Left} size={24} />
                </Pressable>
                <Text className="font-grotesk-bold text-2xl">Templates</Text>
              </View>
              <Button size="sm" onPress={() => router.push('/template-form')}>
                <HugeIcon icon={ICONS.Add} />
                <Text>Add</Text>
              </Button>
            </View>
          }
          ListEmptyComponent={
            templates.isPending ? (
              <ActivityIndicator />
            ) : templates.error ? (
              <View className="items-center gap-3">
                <Text className="text-muted-foreground">Failed to load templates</Text>
                <Button size="sm" variant="outline" onPress={() => templates.refetch()}>
                  <Text>Try again</Text>
                </Button>
              </View>
            ) : (
              <View className="items-center gap-2 py-10">
                <Text className="font-grotesk-semibold">No templates yet</Text>
                <Text className="text-center text-sm text-muted-foreground">
                  Save transactions you record often, like lunch or a monthly bill.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const accountsLabel = describeAccounts(item);
            const missingAccount =
              item.missing.includes('account_id') || item.missing.includes('to_account_id');
            const ready = item.missing.length === 0;
            const lineCount = item.items.filter((line) => line.kind === 'ITEM').length;
            return (
              <View className="gap-3 rounded-3xl border border-border bg-card p-4">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1 gap-1">
                    <View className="flex-row items-center gap-2">
                      <Text className="font-grotesk-semibold" numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View className="rounded-full bg-muted px-2 py-0.5">
                        <Text className="font-grotesk-medium text-xs">
                          {TYPE_LABEL[item.type]}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                      {item.transaction_name}
                      {accountsLabel ? ` · ${accountsLabel}` : ''}
                      {lineCount ? ` · ${lineCount} ${lineCount === 1 ? 'item' : 'items'}` : ''}
                    </Text>
                  </View>
                  <View className="items-end gap-1">
                    <Text className="font-grotesk-semibold">
                      {item.amount === null
                        ? 'Ask every time'
                        : formatMoney({ amount: item.amount, hidden })}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      Used {item.use_count} {item.use_count === 1 ? 'time' : 'times'}
                    </Text>
                  </View>
                </View>
                {missingAccount ? (
                  <View className="self-start rounded-full bg-amber-100 px-2 py-0.5 dark:bg-amber-900/40">
                    <Text className="text-xs text-amber-700 dark:text-amber-300">
                      Choose account
                    </Text>
                  </View>
                ) : null}
                <View className="flex-row gap-2">
                  {ready ? (
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={record.isPending}
                      onPress={() => recordNow(item)}>
                      <Text>Record now</Text>
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onPress={() =>
                      router.push({ pathname: '/template-form', params: { id: item.id } })
                    }>
                    <Text>Edit</Text>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onPress={() => confirmDelete(item)}>
                    <Text className="text-destructive">Delete</Text>
                  </Button>
                </View>
              </View>
            );
          }}
        />
      </SafeAreaView>
    </View>
  );
};

export default TemplatesScreen;
