import { request } from './client.js';

export type Category = {
	id: string;
	name: string;
	type: 'INCOME' | 'OUTCOME';
	icon: string | null;
};

export const listCategories = () => request<Category[]>('/categories');
