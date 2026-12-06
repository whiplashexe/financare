import { AuthScreen } from '@/components/auth.screen';
import { TransactionForm } from '@/components/transaction.form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/error';
import type { CreateTransactionResult, TransactionType } from '@/lib/api/transactions';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import { newIdempotencyKey, useRecordTemplate, useTemplates } from '@/lib/hooks/use.templates';
import { useCreateTransaction } from '@/lib/hooks/use.transactions';
import { dateFromKey, toTransactionInput } from '@/lib/transaction.schema';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

const TYPES: TransactionType[] = ['INCOME', 'OUTCOME', 'TRANSFER'];

const NewTransaction = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string; date?: string }>();
  const accounts = useAccounts();
  const categories = useCategories();
  const templates = useTemplates();
  const create = useCreateTransaction();
  const record = useRecordTemplate();
  const idempotencyKey = useRef(newIdempotencyKey());

  const finish = (result: CreateTransactionResult) => {
    if (result.warnings.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
      Alert.alert('Saved', 'This transaction left the account balance below zero.');
    }
    router.back();
  };

  const initialType = TYPES.find((type) => type === params.type);
  const initialDate = useRef(dateFromKey({ key: params.date })).current;

  if (accounts.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  const activeAccounts = accounts.data?.accounts ?? [];

  if (activeAccounts.length === 0) {
    return (
      <AuthScreen title="New transaction" subtitle="Add an account before recording a transaction">
        <Button onPress={() => router.replace('/new-account')}>
          <Text>Add account</Text>
        </Button>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="New transaction" hideTitle>
      <TransactionForm
        accounts={activeAccounts}
        categories={categories.data ?? []}
        initialType={initialType}
        initialDate={initialDate}
        submitLabel="Save"
        templates={templates.data ?? []}
        onRecordTemplate={async (template) => {
          try {
            const result = await record.mutateAsync({
              id: template.id,
              idempotencyKey: idempotencyKey.current,
            });
            finish(result);
            return 'done';
          } catch (e) {
            if (e instanceof ApiError && e.status === 422) return 'incomplete';
            Alert.alert('Failed', e instanceof ApiError ? e.message : 'Something went wrong');
            return 'incomplete';
          }
        }}
        onSubmit={async (values, images) => {
          const result = await create.mutateAsync({
            input: { ...toTransactionInput(values), ...(images.length ? { images } : {}) },
            idempotencyKey: idempotencyKey.current,
          });
          finish(result);
        }}
      />
    </AuthScreen>
  );
};

export default NewTransaction;
