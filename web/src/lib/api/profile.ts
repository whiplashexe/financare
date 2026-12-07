import type { User } from './auth.js';
import { request } from './client.js';

export const updatePreferences = (input: User['preferences']) =>
	request<User['preferences']>('/me/preferences', { method: 'PATCH', body: input });

export const updateProfile = (input: { name?: string; timezone?: string }) =>
	request<User>('/me', { method: 'PATCH', body: input });

export const changePassword = (input: { current_password: string; new_password: string }) =>
	request<void>('/me/password', { method: 'POST', body: input });

export const logoutAllSessions = () =>
	request<void>('/auth/logout-all', { method: 'POST', body: {} });

export const updateNotificationPreferences = (input: User['notification_preferences']) =>
	request<User['notification_preferences']>('/me/notification-preferences', {
		method: 'PATCH',
		body: input
	});
