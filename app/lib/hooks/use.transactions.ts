import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listLocations,
  listTransactions,
  type TransactionFilter,
  updateTransaction,
} from '@/lib/api/transactions';
import { accountKey } from '@/lib/hooks/use.accounts';
import { dashboardKey } from '@/lib/hooks/use.dashboard';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const transactionKey = ['transactions'] as const;

const detailKey = ({ id }: { id: string }) => [...transactionKey, 'detail', id] as const;

const refreshMoney = (queryClient: ReturnType<typeof useQueryClient>) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: transactionKey }),
    queryClient.invalidateQueries({ queryKey: accountKey }),
    queryClient.invalidateQueries({ queryKey: dashboardKey }),
  ]);

export const useTransactions = ({
  filter,
  enabled = true,
}: {
  filter: TransactionFilter;
  enabled?: boolean;
}) =>
  useQuery({
    queryKey: [...transactionKey, 'list', filter] as const,
    queryFn: () => listTransactions(filter),
    enabled,
  });

export const useTransaction = ({ id }: { id?: string }) =>
  useQuery({
    queryKey: detailKey({ id: id as string }),
    queryFn: () => getTransaction({ id: id as string }),
    enabled: !!id,
  });

export const useUpdateTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateTransaction,
    onSuccess: () => refreshMoney(queryClient),
  });
};

export const useDeleteTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTransaction,
    onSuccess: (_, { id }) => {
      queryClient.removeQueries({ queryKey: detailKey({ id }) });
      return refreshMoney(queryClient);
    },
  });
};

export const useCreateTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTransaction,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKey }),
        queryClient.invalidateQueries({ queryKey: accountKey }),
        queryClient.invalidateQueries({ queryKey: dashboardKey }),
      ]),
  });
};

export const useLocationSuggestions = ({ q, enabled }: { q: string; enabled: boolean }) =>
  useQuery({
    queryKey: [...transactionKey, 'locations', q],
    queryFn: () => listLocations({ q }),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
