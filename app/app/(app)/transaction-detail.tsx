import { SaveTemplateDialog } from '@/components/save.template.dialog';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '@/constants/category.constant';
import { ICONS } from '@/constants/icon.constant';
import { ApiError } from '@/lib/api/error';
import type { Transaction, TransactionItem, TransactionType } from '@/lib/api/transactions';
import { useAuth } from '@/lib/auth/auth.context';
import { formatMoney } from '@/lib/format';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import { useCreateTemplateFromTransaction } from '@/lib/hooks/use.templates';
import { useDeleteTransaction, useTransaction } from '@/lib/hooks/use.transactions';
import { cn } from '@/lib/utils';
import {
  BookmarkAdd01Icon,
  Delete02Icon,
  Edit02Icon,
  Location01Icon,
  Note01Icon,
  Tag01Icon,
} from '@hugeicons/core-free-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TYPE_LABEL: Record<TransactionType, string> = {
  OUTCOME: 'Outcome',
  INCOME: 'Income',
  TRANSFER: 'Transfer',
};

const AMOUNT_CLASS: Record<TransactionType, string> = {
  INCOME: 'text-emerald-600 dark:text-emerald-400',
  OUTCOME: 'text-foreground',
  TRANSFER: 'text-muted-foreground',
};

const formatDateTime = ({ value, timeZone }: { value: string; timeZone?: string }) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));

const signed = ({
  type,
  amount,
  hidden,
}: {
  type: TransactionType;
  amount: number;
  hidden: boolean;
}) => {
  const money = formatMoney({ amount, hidden });
  if (type === 'INCOME') return `+${money}`;
  if (type === 'OUTCOME') return `-${money}`;
  return money;
};

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong');

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <View className="flex-row items-start justify-between gap-4 py-3">
    <Text className="text-muted-foreground">{label}</Text>
    <View className="flex-1 items-end">{children}</View>
  </View>
);

const ItemLine = ({ item, hidden }: { item: TransactionItem; hidden: boolean }) => {
  const detail =
    item.kind === 'ITEM'
      ? `${item.quantity}${item.unit ? ` ${item.unit}` : ''} × ${formatMoney({
          amount: Math.round(item.total_price / (item.quantity || 1)),
          hidden,
        })}`
      : `${item.kind === 'TAX' ? 'Tax' : 'Service'} ${item.rate}%`;

  return (
    <View className="flex-row items-center justify-between gap-3 py-2">
      <View className="flex-1">
        <Text numberOfLines={2}>{item.name}</Text>
        <Text className="text-sm text-muted-foreground">{detail}</Text>
      </View>
      <Text className="font-grotesk-semibold">
        {formatMoney({ amount: item.total_price, hidden })}
      </Text>
    </View>
  );
};

const Details = ({
  transaction,
  hidden,
  timeZone,
  accountName,
  categoryName,
}: {
  transaction: Transaction;
  hidden: boolean;
  timeZone?: string;
  accountName: (id: string | null) => string;
  categoryName?: string;
}) => {
  const isTransfer = transaction.type === 'TRANSFER';
  const lines = transaction.items;
  const hasLines = lines.length > 0;

  return (
    <View className="gap-4">
      <View className="rounded-3xl border border-border bg-card px-4">
        <Row label="Date">
          <Text className="text-right font-grotesk-medium">
            {formatDateTime({ value: transaction.date, timeZone })}
          </Text>
        </Row>
        {isTransfer ? (
          <>
            <View className="h-px bg-border" />
            <Row label="From">
              <Text className="font-grotesk-medium">{accountName(transaction.account_id)}</Text>
            </Row>
            <View className="h-px bg-border" />
            <Row label="To">
              <Text className="font-grotesk-medium">{accountName(transaction.to_account_id)}</Text>
            </Row>
            {transaction.admin_fee ? (
              <>
                <View className="h-px bg-border" />
                <Row label="Admin fee">
                  <Text className="font-grotesk-medium">
                    {formatMoney({ amount: transaction.admin_fee, hidden })}
                  </Text>
                </Row>
              </>
            ) : null}
          </>
        ) : (
          <>
            <View className="h-px bg-border" />
            <Row label="Account">
              <Text className="font-grotesk-medium">{accountName(transaction.account_id)}</Text>
            </Row>
            <View className="h-px bg-border" />
            <Row label="Category">
              <Text className="font-grotesk-medium">{categoryName ?? 'None'}</Text>
            </Row>
          </>
        )}
        {transaction.location ? (
          <>
            <View className="h-px bg-border" />
            <Row label="Location">
              <View className="flex-row items-center gap-1">
                <HugeIcon icon={Location01Icon} size={14} className="text-muted-foreground" />
                <Text className="shrink text-right font-grotesk-medium">
                  {transaction.location}
                </Text>
              </View>
            </Row>
          </>
        ) : null}
        {transaction.source === 'AUTO' ? (
          <>
            <View className="h-px bg-border" />
            <Row label="Recorded">
              <Text className="font-grotesk-medium">Automatically by a plan</Text>
            </Row>
          </>
        ) : null}
      </View>

      {transaction.note ? (
        <View className="gap-2 rounded-3xl border border-border bg-card p-4">
          <View className="flex-row items-center gap-2">
            <HugeIcon icon={Note01Icon} size={16} className="text-muted-foreground" />
            <Text className="font-grotesk-semibold">Note</Text>
          </View>
          <Text>{transaction.note}</Text>
        </View>
      ) : null}

      {transaction.tags.length ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <HugeIcon icon={Tag01Icon} size={16} className="text-muted-foreground" />
          {transaction.tags.map((tag) => (
            <View key={tag} className="rounded-full bg-muted px-3 py-1">
              <Text className="text-sm">{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {hasLines ? (
        <View className="rounded-3xl border border-border bg-card px-4 py-2">
          <View className="flex-row items-center justify-between py-2">
            <Text className="font-grotesk-semibold">Items</Text>
            <Text className="text-sm text-muted-foreground">
              Total {formatMoney({ amount: transaction.items_total, hidden })}
            </Text>
          </View>
          {lines.map((item, index) => (
            <View key={`${item.name}-${index}`} className={cn(index > 0 && 'border-t border-border')}>
              <ItemLine item={item} hidden={hidden} />
            </View>
          ))}
          {transaction.items_total !== transaction.amount ? (
            <Text className="pb-2 pt-1 text-xs text-muted-foreground">
              The amount differs from the items total by{' '}
              {formatMoney({ amount: Math.abs(transaction.amount - transaction.items_total), hidden })}
            </Text>
          ) : null}
        </View>
      ) : null}

      {transaction.images.length ? (
        <View className="gap-2">
          <Text className="font-grotesk-semibold">Photos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {transaction.images.map((image) => (
              <Image
                key={image.id}
                source={{ uri: image.url }}
                className="h-28 w-28 rounded-2xl bg-muted"
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};

const TransactionDetailScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();
  const transaction = useTransaction({ id });
  const accounts = useAccounts();
  const categories = useCategories();
  const remove = useDeleteTransaction();
  const saveTemplate = useCreateTemplateFromTransaction();
  const [dialog, setDialog] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const hidden = user?.preferences.hide_balance ?? false;

  const header = (
    <View className="flex-row items-center gap-2 px-6 pb-2 pt-4">
      <Pressable hitSlop={8} onPress={() => router.back()} accessibilityLabel="Back">
        <HugeIcon icon={ICONS.Arrow.Left} size={24} />
      </Pressable>
      <Text className="font-grotesk-bold text-2xl">Transaction</Text>
    </View>
  );

  if (transaction.isPending) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top']} style={{ flex: 1 }}>
          {header}
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (!transaction.data) {
    const gone = transaction.error instanceof ApiError && transaction.error.status === 404;
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top']} style={{ flex: 1 }}>
          {header}
          <View className="flex-1 items-center justify-center gap-3 p-6">
            <Text className="text-muted-foreground">
              {gone ? 'This transaction no longer exists' : 'Failed to load the transaction'}
            </Text>
            {gone ? null : (
              <Button size="sm" variant="outline" onPress={() => transaction.refetch()}>
                <Text>Try again</Text>
              </Button>
            )}
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const current = transaction.data;
  const isAdminFee = current.parent_transaction_id !== null;
  const accountNames = new Map((accounts.data?.accounts ?? []).map((a) => [a.id, a.name]));
  const accountName = (accountId: string | null) =>
    accountId ? (accountNames.get(accountId) ?? 'Archived') : '-';
  const category = categories.data?.find((item) => item.id === current.category_id);
  const icon =
    current.type === 'TRANSFER'
      ? TYPE_FALLBACK_ICON.TRANSFER
      : (category?.icon && CATEGORY_ICON[category.icon]) || TYPE_FALLBACK_ICON[current.type];

  const confirmDelete = () =>
    Alert.alert(
      'Delete transaction',
      `Move "${current.name}" to the trash? The balance is restored, and you can bring it back within 30 days.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            remove.mutate(
              { id: current.id },
              {
                onSuccess: () => router.back(),
                onError: (e) => Alert.alert('Failed', errorMessage(e)),
              }
            ),
        },
      ]
    );

  const submitTemplate = (name: string) => {
    setDialogError(null);
    saveTemplate.mutate(
      { name, sourceTransactionId: current.id },
      {
        onSuccess: () => {
          setDialog(false);
          Alert.alert('Template saved', `"${name}" is ready on the New transaction screen.`);
        },
        onError: (e) => setDialogError(errorMessage(e)),
      }
    );
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        {header}
        <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
          <View className="items-center gap-3">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-muted">
              <HugeIcon icon={icon} size={30} />
            </View>
            <View className="items-center gap-1">
              <Text className="text-center font-grotesk-semibold text-lg">{current.name}</Text>
              <View className="rounded-full bg-muted px-3 py-0.5">
                <Text className="font-grotesk-medium text-xs">{TYPE_LABEL[current.type]}</Text>
              </View>
            </View>
            <Text
              className={cn('font-grotesk-bold text-4xl', AMOUNT_CLASS[current.type])}
              style={{ lineHeight: 48 }}>
              {signed({ type: current.type, amount: current.amount, hidden })}
            </Text>
          </View>

          <Details
            transaction={current}
            hidden={hidden}
            timeZone={user?.timezone}
            accountName={accountName}
            categoryName={category?.name}
          />

          {isAdminFee ? (
            <Text className="text-center text-sm text-muted-foreground">
              This is the admin fee of a transfer. Edit or delete the transfer to change it.
            </Text>
          ) : (
            <View className="gap-2">
              <Button
                onPress={() =>
                  router.push({ pathname: '/edit-transaction', params: { id: current.id } })
                }>
                <HugeIcon icon={Edit02Icon} size={18} className="text-primary-foreground" />
                <Text>Edit</Text>
              </Button>
              <Button
                variant="secondary"
                onPress={() => {
                  setDialogError(null);
                  setDialog(true);
                }}>
                <HugeIcon icon={BookmarkAdd01Icon} size={18} />
                <Text>Save as template</Text>
              </Button>
              <Button variant="outline" onPress={confirmDelete} disabled={remove.isPending}>
                <HugeIcon icon={Delete02Icon} size={18} className="text-destructive" />
                <Text className="text-destructive">Delete</Text>
              </Button>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
      {dialog ? (
        <SaveTemplateDialog
          visible
          initialName={current.name}
          saving={saveTemplate.isPending}
          error={dialogError}
          onCancel={() => setDialog(false)}
          onSave={submitTemplate}
        />
      ) : null}
    </View>
  );
};

export default TransactionDetailScreen;
