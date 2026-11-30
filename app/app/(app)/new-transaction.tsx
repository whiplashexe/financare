import { AuthScreen } from '@/components/auth.screen';
import { TransactionForm } from '@/components/transaction.form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { TransactionType } from '@/lib/api/transactions';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import { useCreateTransaction } from '@/lib/hooks/use.transactions';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

const TYPES: TransactionType[] = ['INCOME', 'OUTCOME', 'TRANSFER'];

const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const NewTransaction = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const accounts = useAccounts();
  const categories = useCategories();
  const create = useCreateTransaction();
  const idempotencyKey = useRef(newKey());

  const initialType = TYPES.find((type) => type === params.type);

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
    <AuthScreen title="New transaction">
      <TransactionForm
        accounts={activeAccounts}
        categories={categories.data ?? []}
        initialType={initialType}
        submitLabel="Save"
        onSubmit={async (input) => {
          const result = await create.mutateAsync({
            input,
            idempotencyKey: idempotencyKey.current,
          });
          if (result.warnings.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
            Alert.alert('Saved', 'This transaction left the account balance below zero.');
          }
          router.back();
        }}
      />
    </AuthScreen>
  );
};

export default NewTransaction;
