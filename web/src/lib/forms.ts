import { ApiError } from '#lib/api/error.js';
import type { ZodError } from 'zod';

export type FieldErrors = Record<string, string>;

export const fromZod = (error: ZodError): FieldErrors => {
	const result: FieldErrors = {};
	for (const issue of error.issues) {
		const key = issue.path.map(String).join('.');
		if (key && !result[key]) result[key] = issue.message;
	}
	return result;
};

export const fromApi = (error: unknown, fields: string[]) => {
	const result: { fields: FieldErrors; form: string | null } = { fields: {}, form: null };

	if (!(error instanceof ApiError)) {
		result.form = 'Something went wrong';
		return result;
	}

	for (const [key, messages] of Object.entries(error.errors ?? {})) {
		const message = messages[0];
		if (!message) continue;
		if (fields.includes(key)) result.fields[key] = message;
		else result.form ??= message;
	}

	if (Object.keys(result.fields).length || result.form) return result;

	if (error.code === 'CONFLICT' && fields.includes('email')) {
		result.fields.email = error.message;
		return result;
	}

	if (error.status === 429) {
		result.form = error.retryAfter
			? `Too many attempts. Try again in ${error.retryAfter} seconds`
			: 'Too many attempts. Try again later';
		return result;
	}

	result.form = error.message;
	return result;
};
