import { AuthScreen } from '@/components/auth.screen';
import { OneTimePlanForm } from '@/components/one.time.plan.form';
import { RecurringPlanForm } from '@/components/recurring.plan.form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import {
  useCreateOneTimePlan,
  useCreateRecurringPlan,
  useOneTimePlan,
  useRecurringPlan,
  useUpdateOneTimePlan,
  useUpdateRecurringPlan,
} from '@/lib/hooks/use.plans';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

type Kind = 'recurring' | 'one-time';

const PlanFormScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; kind?: string; date?: string }>();
  const id = params.id;
  const [kind, setKind] = useState<Kind>(params.kind === 'one-time' ? 'one-time' : 'recurring');
  const accounts = useAccounts();
  const categories = useCategories();
  const recurring = useRecurringPlan({ id: kind === 'recurring' ? id : undefined });
  const oneTime = useOneTimePlan({ id: kind === 'one-time' ? id : undefined });
  const createRecurring = useCreateRecurringPlan();
  const updateRecurring = useUpdateRecurringPlan();
  const createOneTime = useCreateOneTimePlan();
  const updateOneTime = useUpdateOneTimePlan();

  const loading =
    accounts.isPending ||
    (!!id && (kind === 'recurring' ? recurring.isPending : oneTime.isPending));

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (id && !(kind === 'recurring' ? recurring.data : oneTime.data)) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="text-muted-foreground">Plan not found</Text>
      </View>
    );
  }

  const activeAccounts = accounts.data?.accounts ?? [];

  if (activeAccounts.length === 0) {
    return (
      <AuthScreen title="New plan" subtitle="Add an account before creating a plan">
        <Button onPress={() => router.replace('/new-account')}>
          <Text>Add account</Text>
        </Button>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title={id ? 'Edit plan' : 'New plan'}
      subtitle={
        kind === 'recurring'
          ? 'Bills and income that repeat on a schedule'
          : 'Prepare funds for a single upcoming expense'
      }>
      <View className="gap-8">
        {id ? null : (
          <View className="flex-row gap-2">
            <Button
              className="flex-1"
              variant={kind === 'recurring' ? 'default' : 'outline'}
              onPress={() => setKind('recurring')}>
              <Text>Recurring</Text>
            </Button>
            <Button
              className="flex-1"
              variant={kind === 'one-time' ? 'default' : 'outline'}
              onPress={() => setKind('one-time')}>
              <Text>One-time</Text>
            </Button>
          </View>
        )}
        {kind === 'recurring' ? (
          <RecurringPlanForm
            key="recurring"
            plan={recurring.data}
            accounts={activeAccounts}
            categories={categories.data ?? []}
            submitLabel={id ? 'Save changes' : 'Save plan'}
            onCreate={async (input) => {
              await createRecurring.mutateAsync(input);
              router.back();
            }}
            onUpdate={async (input) => {
              await updateRecurring.mutateAsync({ id: id as string, input });
              router.back();
            }}
          />
        ) : (
          <OneTimePlanForm
            key="one-time"
            plan={oneTime.data}
            initialDate={params.date}
            accounts={activeAccounts}
            submitLabel={id ? 'Save changes' : 'Save plan'}
            onSubmit={async (input) => {
              if (id) await updateOneTime.mutateAsync({ id, input });
              else await createOneTime.mutateAsync(input);
              router.back();
            }}
          />
        )}
      </View>
    </AuthScreen>
  );
};

export default PlanFormScreen;
