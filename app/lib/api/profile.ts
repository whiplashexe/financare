import { request } from '@/lib/api/client';
import type { User } from '@/lib/auth/auth.context';

export type Preferences = User['preferences'];
export type NotificationPreferences = User['notification_preferences'];
export type ProfileInput = { name?: string; timezone?: string };

export const updatePreferences = (input: Preferences) =>
  request<Preferences>('/me/preferences', { method: 'PATCH', body: input });

export const updateProfile = (input: ProfileInput) =>
  request<User>('/me', { method: 'PATCH', body: input });

export const updateNotificationPreferences = (input: NotificationPreferences) =>
  request<NotificationPreferences>('/me/notification-preferences', {
    method: 'PATCH',
    body: input,
  });

export const changePassword = ({
  currentPassword,
  newPassword,
}: {
  currentPassword: string;
  newPassword: string;
}) =>
  request<void>('/me/password', {
    method: 'POST',
    body: { current_password: currentPassword, new_password: newPassword },
  });

export const logoutAllSessions = () => request<void>('/auth/logout-all', { method: 'POST' });
