<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import z from 'zod';

	const schema = z.object({
		name: z.string().trim().min(1, 'Name is required').max(100, 'Name is at most 100 characters')
	});

	const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const current = auth.user?.timezone ?? device;
	const zones = [
		...new Set([...Intl.supportedValuesOf('timeZone'), 'UTC', current, device])
	].sort();

	let name = $state(auth.user?.name ?? '');
	let timezone = $state(current);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = schema.safeParse({ name });
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			return;
		}
		errors = {};

		const input: { name?: string; timezone?: string } = {};
		if (parsed.data.name !== auth.user?.name) input.name = parsed.data.name;
		if (timezone !== auth.user?.timezone) input.timezone = timezone;

		submitting = true;
		try {
			if (input.name || input.timezone) await auth.saveProfile(input);
			await goto(resolve('/(app)/profile'));
		} catch (error) {
			const result = fromApi(error, ['name', 'timezone']);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};
</script>

<svelte:head>
	<title>Edit profile · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">Edit profile</h1>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			<Field.Field data-invalid={!!errors.name}>
				<Field.Label for="name">Name</Field.Label>
				<Input id="name" autocomplete="name" bind:value={name} aria-invalid={!!errors.name} />
				{#if errors.name}
					<Field.Error>{errors.name}</Field.Error>
				{/if}
			</Field.Field>
			<Field.Field data-invalid={!!errors.timezone}>
				<Field.Label for="timezone">Timezone</Field.Label>
				<select
					id="timezone"
					bind:value={timezone}
					class="h-11 w-full rounded-full border border-input bg-background px-4 text-sm"
				>
					{#each zones as zone (zone)}
						<option value={zone}>{zone}</option>
					{/each}
				</select>
				<Field.Description>
					Changing it reschedules reminders that have not been sent yet
				</Field.Description>
				{#if timezone !== device}
					<Button type="button" variant="secondary" onclick={() => (timezone = device)}>
						Use device timezone ({device})
					</Button>
				{/if}
				{#if errors.timezone}
					<Field.Error>{errors.timezone}</Field.Error>
				{/if}
			</Field.Field>
			{#if formError}
				<Field.Error>{formError}</Field.Error>
			{/if}
			<Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
		</Field.Group>
	</form>
</div>
