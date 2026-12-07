<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ApiError } from '#lib/api/error.js';
	import { auth } from '#lib/auth.svelte.js';
	import ToggleSwitch from '#lib/components/toggle-switch.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';

	const current = auth.user?.notification_preferences;

	let sendTime = $state(current?.send_time ?? '08:00');
	let quietOn = $state(!!current?.quiet_hours);
	let start = $state(current?.quiet_hours?.start ?? '22:00');
	let end = $state(current?.quiet_hours?.end ?? '07:00');
	let push = $state(current?.push ?? true);
	let emailFallback = $state(current?.email_fallback ?? false);
	let saving = $state(false);
	let error = $state<string | null>(null);

	let invalid = $derived.by(() => {
		if (!sendTime || (quietOn && (!start || !end))) return 'Every time field is required';
		if (quietOn && start === end) return 'Start and end must be different';
		return null;
	});

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		if (invalid) return;
		saving = true;
		error = null;
		try {
			await auth.saveNotifications({
				send_time: sendTime,
				quiet_hours: quietOn ? { start, end } : null,
				push,
				email_fallback: emailFallback
			});
			await goto(resolve('/(app)/profile'));
		} catch (cause) {
			error = cause instanceof ApiError ? cause.message : 'Something went wrong';
		} finally {
			saving = false;
		}
	};
</script>

<svelte:head>
	<title>Reminders · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="flex-1 text-xl font-bold">Reminders</h1>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			<Field.Field>
				<Field.Label for="send-time">Reminder time</Field.Label>
				<Input id="send-time" type="time" bind:value={sendTime} />
			</Field.Field>
			<div class="flex items-center justify-between gap-4">
				<div>
					<p id="quiet-label" class="font-medium">Quiet hours</p>
					<p class="text-sm text-muted-foreground">Hold reminders during these hours</p>
				</div>
				<ToggleSwitch
					checked={quietOn}
					labelledby="quiet-label"
					onchange={(checked) => (quietOn = checked)}
				/>
			</div>
			{#if quietOn}
				<div class="grid grid-cols-2 gap-3">
					<Field.Field>
						<Field.Label for="quiet-start">From</Field.Label>
						<Input id="quiet-start" type="time" bind:value={start} />
					</Field.Field>
					<Field.Field>
						<Field.Label for="quiet-end">Until</Field.Label>
						<Input id="quiet-end" type="time" bind:value={end} />
					</Field.Field>
				</div>
			{/if}
			<div class="flex items-center justify-between gap-4">
				<div>
					<p id="push-label" class="font-medium">Push notifications</p>
					<p class="text-sm text-muted-foreground">Send reminders to the mobile app</p>
				</div>
				<ToggleSwitch
					checked={push}
					labelledby="push-label"
					onchange={(checked) => (push = checked)}
				/>
			</div>
			<div class="flex items-center justify-between gap-4">
				<div>
					<p id="email-label" class="font-medium">Email fallback</p>
					<p class="text-sm text-muted-foreground">Email you when push can't be delivered</p>
				</div>
				<ToggleSwitch
					checked={emailFallback}
					labelledby="email-label"
					onchange={(checked) => (emailFallback = checked)}
				/>
			</div>
			{#if invalid || error}
				<Field.Error>{invalid ?? error}</Field.Error>
			{/if}
			<Button type="submit" disabled={saving || !!invalid}>
				{saving ? 'Saving...' : 'Save'}
			</Button>
		</Field.Group>
	</form>
</div>
