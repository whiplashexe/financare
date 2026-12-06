import { request } from '@/lib/api/client';

export type CategoryType = 'INCOME' | 'OUTCOME';

export type Category = {
  id: string;
  name: string;
  type: CategoryType;
  icon: string | null;
  is_default: boolean;
  is_fallback: boolean;
};

export type CategoryCreate = { name: string; type: CategoryType; icon?: string };

export type CategoryUpdate = { name?: string; icon?: string | null };

export const listCategories = () => request<Category[]>('/categories');

export const createCategory = (input: CategoryCreate) =>
  request<Category>('/categories', { method: 'POST', body: input });

export const updateCategory = ({ id, input }: { id: string; input: CategoryUpdate }) =>
  request<Category>(`/categories/${id}`, { method: 'PATCH', body: input });

export const deleteCategory = ({ id, confirm = false }: { id: string; confirm?: boolean }) =>
  request<{ moved_transactions: number }>(`/categories/${id}${confirm ? '?confirm=true' : ''}`, {
    method: 'DELETE',
  });
