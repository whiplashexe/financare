import { defineEnvVars } from '@sveltejs/kit/env';
import z from 'zod';

export const variables = defineEnvVars({
	API_URL: {
		public: true,
		static: true,
		schema: z.url().transform((value) => value.replace(/\/+$/, '')),
		description: 'Base URL of the API, including /api/v1'
	}
});
