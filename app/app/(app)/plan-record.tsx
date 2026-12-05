import { AuthScreen } from '@/components/auth.screen';
import { PlanRecordForm } from '@/components/plan.record.form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { formatDayKey } from '@/lib/day';
import { useAccounts } from '@/lib/hooks/use.accounts';
import {
  useCompleteOneTimePlan,
  useConfirmOccurrence,
  useOneTimePlan,
  useRecurringPlan,
} from '@/lib/hooks/use.plans';
import { newIdempotencyKey } from '@/lib/hooks/use.templates';
import { recordDefaults } from '@/lib/record.schema';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

const PlanRecordScreen = () => {
  const router = useRouter();
  const { id, kind, dueDate } = useLocalSearchParams<{
    id?: string;
    kind?: string;
    dueDate?: string;
  }>();
  const isRecurring = kind !== 'one-time';
  const recurring = useRecurringPlan({ id: isRecurring ? id : undefined });
  const oneTime = useOneTimePlan({ id: isRecurring ? undefined : id });
  const accounts = useAccounts();
  const confirm = useConfirmOccurrence();
  const complete = useCompleteOneTimePlan();
  const idempotencyKey = useRef(newIdempotencyKey());

  const query = isRecurring ? recurring : oneTime;

  if (query.isPending || accounts.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  const plan = query.data;
  const activeAccounts = accounts.data?.accounts ?? [];

  if (!plan || (isRecurring && !dueDate)) {
    return (
      <AuthScreen title="Record" subtitle="This plan could not be loaded">
        <Button variant="outline" onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </AuthScreen>
    );
  }

  const preferredAccount = isRecurring
    ? recurring.data?.account_id
    : oneTime.data?.source_account_id;
  const accountId = activeAccounts.some((account) => account.id === preferredAccount)
    ? (preferredAccount as string)
    : (activeAccounts[0]?.id ?? '');
  const amount = isRecurring ? (recurring.data?.amount ?? 0) : (oneTime.data?.target_amount ?? 0);

  const warn = (warnings?: { code: string }[]) => {
    if (warnings?.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
      Alert.alert('Recorded', 'The account balance is now below zero.');
    }
  };

  return (
    <AuthScreen
      title={isRecurring ? 'Record this period' : 'Record outcome'}
      subtitle={
        isRecurring && dueDate ? `${plan.name} · due ${formatDayKey({ key: dueDate })}` : plan.name
      }>
      <PlanRecordForm
        defaults={recordDefaults({ amount, accountId, items: plan.items })}
        accounts={activeAccounts}
        submitLabel="Record"
        onSubmit={async (input) => {
          if (isRecurring) {
            const result = await confirm.mutateAsync({
              id: plan.id,
              dueDate: dueDate as string,
              idempotencyKey: idempotencyKey.current,
              input,
            });
            warn(result.warnings);
          } else {
            const result = await complete.mutateAsync({
              id: plan.id,
              createTransaction: true,
              input,
            });
            warn(result.warnings);
          }
          router.back();
        }}
      />
    </AuthScreen>
  );
};

export default PlanRecordScreen;
