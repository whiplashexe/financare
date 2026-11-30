import { createTransaction, listLocations } from '@/lib/api/transactions';
import { accountKey } from '@/lib/hooks/use.accounts';
import { dashboardKey } from '@/lib/hooks/use.dashboard';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const transactionKey = ['transactions'] as const;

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
