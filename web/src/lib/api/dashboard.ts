import { request } from './client.js';

export type MonthSummary = {
	month: string;
	income: number;
	outcome: number;
	net: number;
};

export type Dashboard = {
	total_balance: number;
	month_summary: MonthSummary;
};

export const getDashboard = () => request<Dashboard>('/dashboard');
