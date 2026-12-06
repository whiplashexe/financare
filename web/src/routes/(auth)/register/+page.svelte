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

	const schema = z
		.object({
			name: z.string().trim().min(1, 'Name is required').max(100, 'Name is at most 100 characters'),
			email: z.email('Email format is not valid'),
			password: z
				.string()
				.min(8, 'Password must be at least 8 characters')
				.max(128, 'Password is at most 128 characters'),
			confirm: z.string()
		})
		.refine((value) => value.password === value.confirm, {
			path: ['confirm'],
			message: 'Passwords do not match'
		});

	let values = $state({ name: '', email: '', password: '', confirm: '' });
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = schema.safeParse({ ...values, email: values.email.trim() });
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		submitting = true;
		try {
			await auth.signUp({
				name: parsed.data.name,
				email: parsed.data.email,
				password: parsed.data.password
			});
		} catch (error) {
			const result = fromApi(error, ['name', 'email', 'password']);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};
</script>

<svelte:head>
	<title>Create account · Financare</title>
</svelte:head>

<Card.Root>
	<Card.Header>
		<Card.Title class="text-xl">Create your account</Card.Title>
		<Card.Description>Track your money, plans, and reminders in one place</Card.Description>
	</Card.Header>
	<Card.Content>
		<form onsubmit={submit} novalidate>
			<Field.Group>
				<Field.Field data-invalid={!!errors.name}>
					<Field.Label for="name">Name</Field.Label>
					<Input
						id="name"
						autocomplete="name"
						bind:value={values.name}
						aria-invalid={!!errors.name}
					/>
					{#if errors.name}
						<Field.Error>{errors.name}</Field.Error>
					{/if}
				</Field.Field>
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
						autocomplete="new-password"
						bind:value={values.password}
						invalid={!!errors.password}
					/>
					{#if errors.password}
						<Field.Error>{errors.password}</Field.Error>
					{/if}
				</Field.Field>
				<Field.Field data-invalid={!!errors.confirm}>
					<Field.Label for="confirm">Confirm password</Field.Label>
					<PasswordInput
						id="confirm"
						autocomplete="new-password"
						bind:value={values.confirm}
						invalid={!!errors.confirm}
					/>
					{#if errors.confirm}
						<Field.Error>{errors.confirm}</Field.Error>
					{/if}
				</Field.Field>
				{#if formError}
					<Field.Error>{formError}</Field.Error>
				{/if}
				<Button type="submit" disabled={submitting}>
					{submitting ? 'Creating account...' : 'Create account'}
				</Button>
				<Field.Description class="text-center">
					Already have an account? <a href={resolve('/(auth)/login')} class="underline">Sign in</a>
				</Field.Description>
			</Field.Group>
		</form>
	</Card.Content>
</Card.Root>
