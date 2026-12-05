import {
  getAccountFlow,
  getMonthlyTrend,
  getOutcomeByCategory,
  type Range,
} from '@/lib/api/reports';
import { useQuery } from '@tanstack/react-query';

export const reportKey = ['reports'] as const;

export const useOutcomeByCategory = ({ range }: { range: Range }) =>
  useQuery({
    queryKey: [...reportKey, 'category', range],
    queryFn: () => getOutcomeByCategory({ range }),
  });

export const useAccountFlow = ({ range, enabled = true }: { range: Range; enabled?: boolean }) =>
  useQuery({
    queryKey: [...reportKey, 'flow', range],
    queryFn: () => getAccountFlow({ range }),
    enabled,
  });

export const useMonthlyTrend = ({ months }: { months: number }) =>
  useQuery({
    queryKey: [...reportKey, 'trend', months],
    queryFn: () => getMonthlyTrend({ months }),
  });
