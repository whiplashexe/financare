<script lang="ts">
	import { resolve } from '$app/paths';
	import { ApiError } from '#lib/api/error.js';
	import { changePassword } from '#lib/api/profile.js';
	import PasswordInput from '#lib/components/password-input.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import z from 'zod';

	const schema = z
		.object({
			current_password: z.string().min(1, 'Current password is required'),
			new_password: z
				.string()
				.min(8, 'Password must be at least 8 characters')
				.max(128, 'Password is at most 128 characters'),
			confirm: z.string()
		})
		.refine((value) => value.new_password === value.confirm, {
			path: ['confirm'],
			message: 'Passwords do not match'
		});

	const empty = () => ({ current_password: '', new_password: '', confirm: '' });

	let values = $state(empty());
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);
	let done = $state(false);

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;
		done = false;

		const parsed = schema.safeParse(values);
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		submitting = true;
		try {
			await changePassword({
				current_password: parsed.data.current_password,
				new_password: parsed.data.new_password
			});
			values = empty();
			done = true;
		} catch (error) {
			if (error instanceof ApiError && error.code === 'PASSWORD_INCORRECT') {
				errors = { current_password: 'Current password is incorrect' };
				return;
			}
			const result = fromApi(error, ['current_password', 'new_password']);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};
</script>

<svelte:head>
	<title>Change password · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<div>
			<h1 class="text-xl font-bold">Change password</h1>
			<p class="text-sm text-muted-foreground">Other devices will be signed out</p>
		</div>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			<Field.Field data-invalid={!!errors.current_password}>
				<Field.Label for="current_password">Current password</Field.Label>
				<PasswordInput
					id="current_password"
					autocomplete="current-password"
					bind:value={values.current_password}
					invalid={!!errors.current_password}
				/>
				{#if errors.current_password}
					<Field.Error>{errors.current_password}</Field.Error>
				{/if}
			</Field.Field>
			<Field.Field data-invalid={!!errors.new_password}>
				<Field.Label for="new_password">New password</Field.Label>
				<PasswordInput
					id="new_password"
					autocomplete="new-password"
					bind:value={values.new_password}
					invalid={!!errors.new_password}
				/>
				{#if errors.new_password}
					<Field.Error>{errors.new_password}</Field.Error>
				{/if}
			</Field.Field>
			<Field.Field data-invalid={!!errors.confirm}>
				<Field.Label for="confirm">Confirm new password</Field.Label>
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
			{#if done}
				<p role="status" class="text-sm font-medium">
					Password changed. Your other devices have been signed out.
				</p>
			{/if}
			<Button type="submit" disabled={submitting}>
				{submitting ? 'Saving...' : 'Change password'}
			</Button>
		</Field.Group>
	</form>
</div>
