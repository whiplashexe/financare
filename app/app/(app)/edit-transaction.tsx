import { AuthScreen } from '@/components/auth.screen';
import { TransactionForm } from '@/components/transaction.form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import { useTransaction, useUpdateTransaction } from '@/lib/hooks/use.transactions';
import { toTransactionUpdate, transactionToValues } from '@/lib/transaction.schema';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, View } from 'react-native';

const EditTransaction = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const transaction = useTransaction({ id });
  const accounts = useAccounts();
  const categories = useCategories();
  const update = useUpdateTransaction();

  if (transaction.isPending || accounts.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!transaction.data) {
    return (
      <AuthScreen title="Edit transaction" subtitle="This transaction could not be loaded">
        <Button variant="outline" onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </AuthScreen>
    );
  }

  const current = transaction.data;
  const activeAccounts = accounts.data?.accounts ?? [];

  return (
    <AuthScreen title="Edit transaction" hideTitle>
      <TransactionForm
        editing
        accounts={activeAccounts}
        categories={categories.data ?? []}
        initialValues={transactionToValues({ transaction: current })}
        submitLabel="Save changes"
        onSubmit={async (values) => {
          const result = await update.mutateAsync({
            id: current.id,
            input: toTransactionUpdate(values),
          });
          if (result.warnings.some((warning) => warning.code === 'NEGATIVE_BALANCE')) {
            Alert.alert('Saved', 'This change left an account balance below zero.');
          }
          router.back();
        }}
      />
    </AuthScreen>
  );
};

export default EditTransaction;
