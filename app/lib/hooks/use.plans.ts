import {
  cancelOneTimePlan,
  completeOneTimePlan,
  confirmOccurrence,
  createOneTimePlan,
  createRecurringPlan,
  deleteOneTimePlan,
  deleteRecurringPlan,
  getOneTimePlan,
  getRecurringPlan,
  listOneTimePlans,
  listRecurringPlans,
  pauseRecurringPlan,
  resumeRecurringPlan,
  skipOccurrence,
  updateOneTimePlan,
  updateRecurringPlan,
} from '@/lib/api/plans';
import { accountKey } from '@/lib/hooks/use.accounts';
import { dashboardKey } from '@/lib/hooks/use.dashboard';
import { reportKey } from '@/lib/hooks/use.reports';
import { transactionKey } from '@/lib/hooks/use.transactions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const planKey = ['plans'] as const;
const recurringKey = [...planKey, 'recurring'] as const;
const oneTimeKey = [...planKey, 'one-time'] as const;

export const useRecurringPlans = () =>
  useQuery({ queryKey: recurringKey, queryFn: listRecurringPlans });

export const useRecurringPlan = ({ id }: { id?: string }) =>
  useQuery({
    queryKey: [...recurringKey, id],
    queryFn: () => getRecurringPlan({ id: id as string }),
    enabled: !!id,
  });

export const useOneTimePlans = () => useQuery({ queryKey: oneTimeKey, queryFn: listOneTimePlans });

export const useOneTimePlan = ({ id }: { id?: string }) =>
  useQuery({
    queryKey: [...oneTimeKey, id],
    queryFn: () => getOneTimePlan({ id: id as string }),
    enabled: !!id,
  });

const usePlanMutation = <TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  { money = false }: { money?: boolean } = {}
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: planKey }),
        ...(money
          ? [
              queryClient.invalidateQueries({ queryKey: transactionKey }),
              queryClient.invalidateQueries({ queryKey: accountKey }),
              queryClient.invalidateQueries({ queryKey: dashboardKey }),
              queryClient.invalidateQueries({ queryKey: reportKey }),
            ]
          : []),
      ]),
  });
};

export const useCreateRecurringPlan = () => usePlanMutation(createRecurringPlan);
export const useUpdateRecurringPlan = () => usePlanMutation(updateRecurringPlan);
export const useDeleteRecurringPlan = () => usePlanMutation(deleteRecurringPlan, { money: true });
export const usePauseRecurringPlan = () => usePlanMutation(pauseRecurringPlan);
export const useResumeRecurringPlan = () => usePlanMutation(resumeRecurringPlan);
export const useConfirmOccurrence = () => usePlanMutation(confirmOccurrence, { money: true });
export const useSkipOccurrence = () => usePlanMutation(skipOccurrence);

export const useCreateOneTimePlan = () => usePlanMutation(createOneTimePlan);
export const useUpdateOneTimePlan = () => usePlanMutation(updateOneTimePlan);
export const useDeleteOneTimePlan = () => usePlanMutation(deleteOneTimePlan, { money: true });
export const useCancelOneTimePlan = () => usePlanMutation(cancelOneTimePlan);
export const useCompleteOneTimePlan = () => usePlanMutation(completeOneTimePlan, { money: true });
