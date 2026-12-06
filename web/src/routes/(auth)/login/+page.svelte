<script lang="ts">
	import { resolve } from '$app/paths';
	import PasswordInput from '#lib/components/password-input.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { auth } from '#lib/auth.svelte.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import z from 'zod';

	const schema = z.object({
		email: z.email('Email format is not valid'),
		password: z.string().min(1, 'Password is required')
	});

	let values = $state({ email: '', password: '' });
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = schema.safeParse({ email: values.email.trim(), password: values.password });
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		submitting = true;
		try {
			await auth.signIn(parsed.data);
		} catch (error) {
			const result = fromApi(error, ['email', 'password']);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};
</script>

<svelte:head>
	<title>Sign in · Financare</title>
</svelte:head>

<Card.Root>
	<Card.Header>
		<Card.Title class="text-xl">Welcome back</Card.Title>
		<Card.Description>Sign in to see your accounts and transactions</Card.Description>
	</Card.Header>
	<Card.Content>
		<form onsubmit={submit} novalidate>
			<Field.Group>
				<Field.Field data-invalid={!!errors.email}>
					<Field.Label for="email">Email</Field.Label>
					<Input
						id="email"
						type="email"
						autocomplete="email"
						placeholder="you@example.com"
						bind:value={values.email}
						aria-invalid={!!errors.email}
					/>
					{#if errors.email}
						<Field.Error>{errors.email}</Field.Error>
					{/if}
				</Field.Field>
				<Field.Field data-invalid={!!errors.password}>
					<Field.Label for="password">Password</Field.Label>
					<PasswordInput
						id="password"
						autocomplete="current-password"
						bind:value={values.password}
						invalid={!!errors.password}
					/>
					{#if errors.password}
						<Field.Error>{errors.password}</Field.Error>
					{/if}
				</Field.Field>
				{#if formError}
					<Field.Error>{formError}</Field.Error>
				{/if}
				<Button type="submit" disabled={submitting}>
					{submitting ? 'Signing in...' : 'Sign in'}
				</Button>
				<Field.Description class="text-center">
					Don't have an account? <a href={resolve('/(auth)/register')} class="underline">
						Create one
					</a>
				</Field.Description>
			</Field.Group>
		</form>
	</Card.Content>
</Card.Root>
