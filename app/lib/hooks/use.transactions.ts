import { uploadPhoto } from '@/lib/api/uploads';
import {
  attachImage,
  createTransaction,
  deleteImage,
  deleteTransaction,
  getTransaction,
  listLocations,
  listTransactions,
  listTrash,
  purgeTransaction,
  restoreTransaction,
  type TransactionFilter,
  updateTransaction,
} from '@/lib/api/transactions';
import { accountKey } from '@/lib/hooks/use.accounts';
import { dashboardKey } from '@/lib/hooks/use.dashboard';
import { reportKey } from '@/lib/hooks/use.reports';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const transactionKey = ['transactions'] as const;

const detailKey = ({ id }: { id: string }) => [...transactionKey, 'detail', id] as const;

const refreshMoney = (queryClient: ReturnType<typeof useQueryClient>) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: transactionKey }),
    queryClient.invalidateQueries({ queryKey: accountKey }),
    queryClient.invalidateQueries({ queryKey: dashboardKey }),
    queryClient.invalidateQueries({ queryKey: reportKey }),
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
        queryClient.invalidateQueries({ queryKey: reportKey }),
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

export const trashKey = [...transactionKey, 'trash'] as const;

export const useTrash = () => useQuery({ queryKey: trashKey, queryFn: listTrash });

export const useRestoreTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: restoreTransaction,
    onSuccess: () => refreshMoney(queryClient),
  });
};

export const usePurgeTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: purgeTransaction,
    onSuccess: (_, { id }) => {
      queryClient.removeQueries({ queryKey: detailKey({ id }) });
      return queryClient.invalidateQueries({ queryKey: trashKey });
    },
  });
};

export const useAddPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, uri }: { id: string; uri: string }) => {
      const image = await uploadPhoto({ uri });
      return attachImage({ id, image });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKey }),
  });
};

export const useDeletePhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteImage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKey }),
  });
};
