import { API_URL } from '$app/env/public';
import { ApiError } from './error.js';
import { getAccessToken, setAccessToken } from './token.js';

type Options = {
	method?: string;
	body?: unknown;
	auth?: boolean;
	headers?: Record<string, string>;
};

type Envelope<T> = {
	success: boolean;
	message: string;
	statusCode: number;
	code?: string;
	errors?: Record<string, string[]>;
	data?: T;
};

type RefreshResult = {
	access_token: string;
	access_expires_in: number;
};

const WEB_HEADERS = { 'X-Client': 'web', 'X-Requested-With': 'fetch' };

let refreshing: Promise<void> | null = null;
let onSessionLost: () => void = () => {};

export const setSessionLostHandler = (handler: () => void) => {
	onSessionLost = handler;
};

const send = async <T>(path: string, options: Options, retried: boolean): Promise<T> => {
	const { method = 'GET', body, auth = true } = options;

	const headers: Record<string, string> = { ...WEB_HEADERS, ...options.headers };
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	const access = getAccessToken();
	if (auth && access) headers.Authorization = `Bearer ${access}`;

	let res: Response;
	try {
		res = await fetch(`${API_URL}${path}`, {
			method,
			headers,
			credentials: 'include',
			body: body === undefined ? undefined : JSON.stringify(body)
		});
	} catch {
		throw new ApiError(0, 'NETWORK', 'Cannot reach the server');
	}

	const rejected =
		res.status === 401 &&
		(await res
			.clone()
			.json()
			.then((json) => json?.code === 'PASSWORD_INCORRECT')
			.catch(() => false));

	if (res.status === 401 && auth && !retried && !rejected) {
		await refreshSession();
		return send<T>(path, options, true);
	}

	if (res.status === 204) return undefined as T;

	const json = (await res.json().catch(() => null)) as Envelope<T> | null;

	if (!res.ok || !json?.success) {
		const retryAfter = Number(res.headers.get('Retry-After')) || undefined;
		throw new ApiError(
			res.status,
			json?.code ?? 'UNKNOWN',
			json?.message ?? 'Something went wrong',
			json?.errors,
			retryAfter,
			json?.data
		);
	}

	return json.data as T;
};

export const request = <T>(path: string, options: Options = {}) => send<T>(path, options, false);

const doRefresh = async () => {
	try {
		const result = await request<RefreshResult>('/auth/refresh', {
			method: 'POST',
			body: {},
			auth: false
		});
		setAccessToken(result.access_token);
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) {
			setAccessToken(null);
			onSessionLost();
		}
		throw error;
	}
};

const refreshSession = () => {
	if (!refreshing) {
		refreshing = doRefresh().finally(() => {
			refreshing = null;
		});
	}
	return refreshing;
};

export const restoreSession = () => refreshSession();
