import {
  createTemplate,
  createTemplateFromTransaction,
  deleteTemplate,
  getTemplate,
  listTemplates,
  recordTemplate,
  updateTemplate,
} from '@/lib/api/templates';
import { accountKey } from '@/lib/hooks/use.accounts';
import { dashboardKey } from '@/lib/hooks/use.dashboard';
import { reportKey } from '@/lib/hooks/use.reports';
import { transactionKey } from '@/lib/hooks/use.transactions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const templateKey = ['templates'] as const;

export const newIdempotencyKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export const useTemplates = () => useQuery({ queryKey: templateKey, queryFn: listTemplates });

export const useTemplate = ({ id }: { id?: string }) =>
  useQuery({
    queryKey: [...templateKey, id],
    queryFn: () => getTemplate({ id: id as string }),
    enabled: !!id,
  });

const useTemplateMutation = <TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: templateKey }),
  });
};

export const useCreateTemplate = () => useTemplateMutation(createTemplate);

export const useCreateTemplateFromTransaction = () =>
  useTemplateMutation(createTemplateFromTransaction);

export const useUpdateTemplate = () => useTemplateMutation(updateTemplate);

export const useDeleteTemplate = () => useTemplateMutation(deleteTemplate);

export const useRecordTemplate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordTemplate,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: templateKey }),
        queryClient.invalidateQueries({ queryKey: transactionKey }),
        queryClient.invalidateQueries({ queryKey: accountKey }),
        queryClient.invalidateQueries({ queryKey: dashboardKey }),
        queryClient.invalidateQueries({ queryKey: reportKey }),
      ]),
  });
};
