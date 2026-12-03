import { StatusBadge } from '@/components/plan.cards';
import { TransactionTimeline } from '@/components/transaction.timeline';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import { ApiError } from '@/lib/api/error';
import type { TemplateItem } from '@/lib/api/templates';
import type { OneTimePlanDetail, RecurringPlanDetail } from '@/lib/api/plans';
import { useAuth } from '@/lib/auth/auth.context';
import { dayKeyOf, dueLabel, formatDayKey } from '@/lib/day';
import { formatMoney } from '@/lib/format';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import {
  useCancelOneTimePlan,
  useCompleteOneTimePlan,
  useConfirmOccurrence,
  useDeleteOneTimePlan,
  useDeleteRecurringPlan,
  useOneTimePlan,
  usePauseRecurringPlan,
  useRecurringPlan,
  useResumeRecurringPlan,
  useSkipOccurrence,
} from '@/lib/hooks/use.plans';
import { newIdempotencyKey } from '@/lib/hooks/use.templates';
import { offsetLabel, repeatLabel } from '@/lib/plan.schema';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong');

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <View className="flex-row items-start justify-between gap-4 py-2">
    <Text className="text-sm text-muted-foreground">{label}</Text>
    <View className="flex-1 items-end">
      {typeof children === 'string' ? (
        <Text className="text-right font-grotesk-medium">{children}</Text>
      ) : (
        children
      )}
    </View>
  </View>
);

const PlanItems = ({ items, hidden }: { items: TemplateItem[]; hidden: boolean }) => {
  if (items.length === 0) return null;
  return (
    <View className="gap-2">
      <Text className="font-grotesk-bold text-lg">Items</Text>
      <View className="rounded-3xl border border-border bg-card px-5 py-2">
        {items.map((item, index) => (
          <Row
            key={`${item.name}-${index}`}
            label={
              item.kind === 'ITEM'
                ? `${item.name} · ${item.quantity}${item.unit ? ` ${item.unit}` : ''}`
                : `${item.kind === 'TAX' ? 'Tax' : 'Service'} ${item.rate ?? ''}%`
            }>
            {formatMoney({ amount: item.total_price, hidden })}
          </Row>
        ))}
      </View>
    </View>
  );
};

const Shell = ({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
}) => (
  <View className="flex-1 bg-background">
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
      <View className="flex-row items-center gap-2 px-6 py-3">
        <Pressable hitSlop={8} onPress={onBack} accessibilityLabel="Back">
          <HugeIcon icon={ICONS.Arrow.Left} size={24} />
        </Pressable>
        <Text className="flex-1 font-grotesk-bold text-2xl" numberOfLines={1}>
          {title}
        </Text>
      </View>
      {children}
    </SafeAreaView>
  </View>
);

const PlanDetail = () => {
  const router = useRouter();
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: string }>();
  const isRecurring = kind !== 'one-time';
  const recurring = useRecurringPlan({ id: isRecurring ? id : undefined });
  const oneTime = useOneTimePlan({ id: isRecurring ? undefined : id });
  const query = isRecurring ? recurring : oneTime;
  const { user } = useAuth();
  const accounts = useAccounts();
  const categories = useCategories();
  const hidden = user?.preferences.hide_balance ?? false;
  const today = dayKeyOf({ date: new Date(), timeZone: user?.timezone });
  const confirmKey = useRef(newIdempotencyKey());

  const accountName = (accountId: string | null) =>
    accountId
      ? (accounts.data?.accounts.find((account) => account.id === accountId)?.name ?? 'Archived')
      : null;

  const body = () => {
    if (query.isPending) return <ActivityIndicator />;
    if (!query.data) {
      return (
        <View className="items-center gap-3 p-6">
          <Text className="text-muted-foreground">
            {query.error && !(query.error instanceof ApiError && query.error.status === 404)
              ? 'Failed to load this plan'
              : 'This plan no longer exists'}
          </Text>
          <Button variant="outline" onPress={() => query.refetch()}>
            <Text>Try again</Text>
          </Button>
        </View>
      );
    }
    return isRecurring ? (
      <RecurringBody
        plan={recurring.data as RecurringPlanDetail}
        today={today}
        hidden={hidden}
        accountName={accountName}
        categoryName={(categoryId) =>
          categories.data?.find((category) => category.id === categoryId)?.name ?? null
        }
        accounts={accounts.data?.accounts ?? []}
        categories={categories.data ?? []}
        timeZone={user?.timezone}
        confirmKey={confirmKey}
        onClose={() => router.back()}
      />
    ) : (
      <OneTimeBody
        plan={oneTime.data as OneTimePlanDetail}
        today={today}
        hidden={hidden}
        accountName={accountName}
        accounts={accounts.data?.accounts ?? []}
        categories={categories.data ?? []}
        timeZone={user?.timezone}
        onClose={() => router.back()}
      />
    );
  };

  return (
    <Shell title={query.data?.name ?? 'Plan'} onBack={() => router.back()}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>{body()}</ScrollView>
    </Shell>
  );
};

type SharedProps = {
  today: string;
  hidden: boolean;
  accountName: (id: string | null) => string | null;
  accounts: import('@/lib/api/accounts').Account[];
  categories: import('@/lib/api/categories').Category[];
  timeZone?: string;
  onClose: () => void;
};

const RecurringBody = ({
  plan,
  today,
  hidden,
  accountName,
  categoryName,
  accounts,
  categories,
  timeZone,
  confirmKey,
  onClose,
}: SharedProps & {
  plan: RecurringPlanDetail;
  categoryName: (id: string | null) => string | null;
  confirmKey: { current: string };
}) => {
  const router = useRouter();
  const confirm = useConfirmOccurrence();
  const skip = useSkipOccurrence();
  const pause = usePauseRecurringPlan();
  const resume = useResumeRecurringPlan();
  const remove = useDeleteRecurringPlan();
  const income = plan.type === 'INCOME';
  const due = plan.next_due_date;
  const busy = confirm.isPending || skip.isPending || pause.isPending || resume.isPending;
  const frequency = repeatLabel({ frequency: plan.frequency, interval: plan.interval });

  const fail = (e: unknown) => Alert.alert('Failed', errorMessage(e));

  const confirmDue = () => {
    if (!due) return;
    Alert.alert(
      income ? 'Already received?' : 'Already paid?',
      `Record ${formatMoney({ amount: plan.amount, hidden: false })} for ${formatDayKey({ key: due })}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Record',
          onPress: () =>
            confirm.mutate(
              { id: plan.id, dueDate: due, idempotencyKey: confirmKey.current },
              {
                onSuccess: (result) => {
                  confirmKey.current = newIdempotencyKey();
                  if (result.warnings?.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
                    Alert.alert('Recorded', 'The account balance is now below zero.');
                  }
                },
                onError: fail,
              }
            ),
        },
      ]
    );
  };

  const skipDue = () => {
    if (!due) return;
    Alert.alert(
      'Skip this period?',
      `No transaction will be recorded for ${formatDayKey({ key: due })}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Skip',
          onPress: () => skip.mutate({ id: plan.id, dueDate: due }, { onError: fail }),
        },
      ]
    );
  };

  const confirmDelete = () =>
    Alert.alert('Delete plan', `Delete "${plan.name}"? Recorded transactions are kept.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate({ id: plan.id }, { onSuccess: onClose, onError: fail }),
      },
    ]);

  return (
    <>
      <View className="gap-1 rounded-3xl border border-border bg-card p-5">
        <View className="flex-row items-center gap-2">
          <StatusBadge label={income ? 'Income' : 'Outcome'} />
          {plan.status !== 'ACTIVE' ? (
            <StatusBadge label={plan.status === 'PAUSED' ? 'Paused' : 'Ended'} />
          ) : null}
        </View>
        <Text className="font-grotesk-bold text-3xl">
          {formatMoney({ amount: plan.amount, hidden })}
        </Text>
        <Text className="text-muted-foreground">{frequency}</Text>
        {due && plan.status === 'ACTIVE' ? (
          <Text className="mt-2 font-grotesk-semibold">
            {formatDayKey({ key: due })} · {dueLabel({ key: due, today })}
          </Text>
        ) : null}
      </View>

      {plan.needs_account_change ? (
        <View className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <Text className="text-sm">
            The account for this plan was archived. Edit the plan to choose a different account.
          </Text>
        </View>
      ) : null}

      <View className="rounded-3xl border border-border bg-card px-5 py-2">
        <Row label="Account">{accountName(plan.account_id) ?? '-'}</Row>
        <Row label="Category">{categoryName(plan.category_id) ?? '-'}</Row>
        <Row label="Started">{formatDayKey({ key: plan.start_date })}</Row>
        <Row label="Ends">
          {plan.end_date ? formatDayKey({ key: plan.end_date }) : 'No end date'}
        </Row>
        <Row label="Reminders">
          {plan.reminder_offsets.map((offset) => offsetLabel({ offset })).join(', ')}
        </Row>
        <Row label="Auto-record">{plan.auto_record ? 'On' : 'Off'}</Row>
      </View>

      <PlanItems items={plan.items} hidden={hidden} />

      {plan.status === 'ACTIVE' && due ? (
        <View className="gap-2">
          <Button onPress={confirmDue} disabled={busy}>
            <Text>{income ? 'Already received' : 'Already paid'}</Text>
          </Button>
          <Button variant="secondary" onPress={skipDue} disabled={busy}>
            <Text>Skip this period</Text>
          </Button>
        </View>
      ) : null}

      <View className="flex-row gap-2">
        {plan.status === 'ACTIVE' ? (
          <Button
            className="flex-1"
            variant="outline"
            disabled={busy}
            onPress={() => pause.mutate({ id: plan.id }, { onError: fail })}>
            <Text>Pause</Text>
          </Button>
        ) : null}
        {plan.status === 'PAUSED' ? (
          <Button
            className="flex-1"
            variant="outline"
            disabled={busy}
            onPress={() => resume.mutate({ id: plan.id }, { onError: fail })}>
            <Text>Resume</Text>
          </Button>
        ) : null}
        {plan.status !== 'ENDED' ? (
          <Button
            className="flex-1"
            variant="outline"
            onPress={() =>
              router.push({ pathname: '/plan-form', params: { id: plan.id, kind: 'recurring' } })
            }>
            <Text>Edit</Text>
          </Button>
        ) : null}
        <Button className="flex-1" variant="outline" onPress={confirmDelete}>
          <Text className="text-destructive">Delete</Text>
        </Button>
      </View>

      {plan.occurrences.length > 0 ? (
        <View className="gap-2">
          <Text className="font-grotesk-bold text-lg">History</Text>
          <View className="rounded-3xl border border-border bg-card px-5 py-2">
            {plan.occurrences.map((occurrence) => (
              <Row key={occurrence.due_date} label={formatDayKey({ key: occurrence.due_date })}>
                {occurrence.outcome === 'SKIPPED'
                  ? 'Skipped'
                  : occurrence.outcome === 'AUTO_RECORDED'
                    ? 'Auto-recorded'
                    : 'Recorded'}
              </Row>
            ))}
          </View>
        </View>
      ) : null}

      {plan.transactions.length > 0 ? (
        <View className="-mx-6 gap-2">
          <Text className="px-6 font-grotesk-bold text-lg">Transactions</Text>
          <TransactionTimeline
            transactions={plan.transactions}
            accounts={accounts}
            categories={categories}
            hidden={hidden}
            timeZone={timeZone}
            showDate
          />
        </View>
      ) : null}
    </>
  );
};

const OneTimeBody = ({
  plan,
  today,
  hidden,
  accountName,
  accounts,
  categories,
  timeZone,
  onClose,
}: SharedProps & { plan: OneTimePlanDetail }) => {
  const router = useRouter();
  const complete = useCompleteOneTimePlan();
  const cancel = useCancelOneTimePlan();
  const remove = useDeleteOneTimePlan();
  const open = plan.status === 'PLANNED' || plan.status === 'MISSED';
  const busy = complete.isPending || cancel.isPending;

  const fail = (e: unknown) => Alert.alert('Failed', errorMessage(e));

  const finish = ({ createTransaction }: { createTransaction: boolean }) =>
    complete.mutate(
      { id: plan.id, createTransaction },
      {
        onError: (e) => {
          const missing =
            e instanceof ApiError && e.status === 422 && createTransaction
              ? 'Choose a source account first by editing this plan.'
              : errorMessage(e);
          Alert.alert('Failed', missing);
        },
      }
    );

  const askComplete = () =>
    Alert.alert(
      'Complete plan',
      `Record an outcome of ${formatMoney({ amount: plan.target_amount, hidden: false })}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Just mark done', onPress: () => finish({ createTransaction: false }) },
        { text: 'Record outcome', onPress: () => finish({ createTransaction: true }) },
      ]
    );

  const askCancel = () =>
    Alert.alert('Cancel plan', `Cancel "${plan.name}"? Reminders will stop.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel plan',
        style: 'destructive',
        onPress: () => cancel.mutate({ id: plan.id }, { onError: fail }),
      },
    ]);

  const askDelete = () =>
    Alert.alert('Delete plan', `Delete "${plan.name}"? Recorded transactions are kept.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate({ id: plan.id }, { onSuccess: onClose, onError: fail }),
      },
    ]);

  const funding = plan.funding;

  return (
    <>
      <View className="gap-1 rounded-3xl border border-border bg-card p-5">
        <View className="flex-row items-center gap-2">
          <StatusBadge
            label={
              { PLANNED: 'Planned', DONE: 'Done', MISSED: 'Missed', CANCELLED: 'Cancelled' }[
                plan.status
              ]
            }
            tone={plan.status === 'MISSED' ? 'warn' : plan.status === 'DONE' ? 'good' : 'mute'}
          />
        </View>
        <Text className="font-grotesk-bold text-3xl">
          {formatMoney({ amount: plan.target_amount, hidden })}
        </Text>
        <Text className="mt-2 font-grotesk-semibold">
          {formatDayKey({ key: plan.date })}
          {open ? ` · ${dueLabel({ key: plan.date, today })}` : ''}
        </Text>
      </View>

      {funding ? (
        <View className="gap-1 rounded-3xl border border-border bg-card p-5">
          <Text
            className={
              funding.sufficient
                ? 'font-grotesk-semibold text-emerald-600 dark:text-emerald-400'
                : 'font-grotesk-semibold text-destructive'
            }>
            {funding.sufficient ? 'Funds sufficient' : 'Funds insufficient'}
          </Text>
          {hidden ? null : (
            <Text className="text-sm text-muted-foreground">
              {`Available ${formatMoney({ amount: funding.available, hidden })}`}
              {funding.sufficient
                ? ''
                : ` · Short ${formatMoney({ amount: funding.shortfall, hidden })}`}
            </Text>
          )}
        </View>
      ) : null}

      <View className="rounded-3xl border border-border bg-card px-5 py-2">
        <Row label="Source account">{accountName(plan.source_account_id) ?? 'Total balance'}</Row>
        <Row label="Location">{plan.location ?? '-'}</Row>
        <Row label="Note">{plan.note ?? '-'}</Row>
        <Row label="Reminders">
          {plan.reminder_offsets.map((offset) => offsetLabel({ offset })).join(', ')}
        </Row>
      </View>

      <PlanItems items={plan.items} hidden={hidden} />

      {open ? (
        <View className="gap-2">
          <Button onPress={askComplete} disabled={busy}>
            <Text>Complete</Text>
          </Button>
          <View className="flex-row gap-2">
            <Button
              className="flex-1"
              variant="outline"
              onPress={() =>
                router.push({ pathname: '/plan-form', params: { id: plan.id, kind: 'one-time' } })
              }>
              <Text>Edit</Text>
            </Button>
            <Button className="flex-1" variant="outline" onPress={askCancel} disabled={busy}>
              <Text>Cancel plan</Text>
            </Button>
          </View>
        </View>
      ) : null}
      <Button variant="outline" onPress={askDelete}>
        <Text className="text-destructive">Delete</Text>
      </Button>

      {plan.transactions.length > 0 ? (
        <View className="-mx-6 gap-2">
          <Text className="px-6 font-grotesk-bold text-lg">Transactions</Text>
          <TransactionTimeline
            transactions={plan.transactions}
            accounts={accounts}
            categories={categories}
            hidden={hidden}
            timeZone={timeZone}
            showDate
          />
        </View>
      ) : null}
    </>
  );
};

export default PlanDetail;
