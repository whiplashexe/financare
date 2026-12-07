import { request } from './client.js';

export type Category = {
	id: string;
	name: string;
	type: 'INCOME' | 'OUTCOME';
	icon: string | null;
	is_default: boolean;
	is_fallback: boolean;
};

export const listCategories = () => request<Category[]>('/categories');

export const createCategory = (input: { name: string; type: Category['type']; icon?: string }) =>
	request<Category>('/categories', { method: 'POST', body: input });

export const updateCategory = (id: string, input: { name?: string; icon?: string | null }) =>
	request<Category>(`/categories/${id}`, { method: 'PATCH', body: input });

export const deleteCategory = (id: string, confirm = false) =>
	request<{ moved_transactions: number }>(`/categories/${id}${confirm ? '?confirm=true' : ''}`, {
		method: 'DELETE'
	});
