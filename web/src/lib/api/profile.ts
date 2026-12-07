import type { User } from './auth.js';
import { request } from './client.js';

export const updatePreferences = (input: User['preferences']) =>
	request<User['preferences']>('/me/preferences', { method: 'PATCH', body: input });
