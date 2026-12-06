import { request } from './client.js';
import { setAccessToken } from './token.js';

export type User = {
	id: string;
	name: string;
	email: string;
	timezone: string;
	preferences: { hide_balance: boolean };
	notification_preferences: {
		send_time: string;
		quiet_hours: { start: string; end: string } | null;
		push: boolean;
		email_fallback: boolean;
	};
};

type AuthResult = {
	user: Pick<User, 'id' | 'name' | 'email' | 'timezone'>;
	access_token: string;
	access_expires_in: number;
};

export const login = async ({ email, password }: { email: string; password: string }) => {
	const result = await request<AuthResult>('/auth/login', {
		method: 'POST',
		body: { email, password },
		auth: false
	});
	setAccessToken(result.access_token);
};

export const register = async ({
	name,
	email,
	password
}: {
	name: string;
	email: string;
	password: string;
}) => {
	const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const result = await request<AuthResult>('/auth/register', {
		method: 'POST',
		body: { name, email, password, timezone },
		auth: false
	});
	setAccessToken(result.access_token);
};

export const logout = () =>
	request<void>('/auth/logout', { method: 'POST', body: {}, auth: false });

export const getProfile = () => request<User>('/me');
