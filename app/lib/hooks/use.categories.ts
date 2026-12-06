import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@/lib/api/categories';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const categoryKey = ['categories'] as const;

export const useCategories = () =>
  useQuery({ queryKey: categoryKey, queryFn: listCategories, staleTime: 5 * 60_000 });

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKey }),
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKey }),
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => queryClient.invalidateQueries(),
  });
};
