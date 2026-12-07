<script lang="ts">
	import { ApiError } from '#lib/api/error.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	let { onsave }: { onsave: (name: string) => Promise<void> } = $props();

	let open = $state(false);
	let name = $state('');
	let saving = $state(false);
	let error = $state<string | null>(null);
	let saved = $state(false);

	const save = async () => {
		if (!name.trim() || saving) return;
		saving = true;
		error = null;
		try {
			await onsave(name.trim());
			open = false;
			name = '';
			saved = true;
		} catch (cause) {
			if (cause instanceof ApiError) {
				error = Object.values(cause.errors ?? {})[0]?.[0] ?? cause.message;
			} else {
				error = cause instanceof Error ? cause.message : 'Something went wrong';
			}
		} finally {
			saving = false;
		}
	};

	const keydown = (event: KeyboardEvent) => {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		save();
	};
</script>

{#if open}
	<Field.Field class="rounded-3xl border p-4">
		<Field.Label for="template_name">Template name</Field.Label>
		<Input
			id="template_name"
			placeholder="Office lunch"
			maxlength={50}
			bind:value={name}
			onkeydown={keydown}
		/>
		{#if error}
			<Field.Error>{error}</Field.Error>
		{/if}
		<div class="grid grid-cols-2 gap-2">
			<Button type="button" variant="outline" disabled={saving} onclick={() => (open = false)}>
				Cancel
			</Button>
			<Button type="button" disabled={saving || !name.trim()} onclick={save}>
				{saving ? 'Saving...' : 'Save template'}
			</Button>
		</div>
	</Field.Field>
{:else}
	<Button
		type="button"
		variant="outline"
		onclick={() => {
			open = true;
			saved = false;
			error = null;
		}}
	>
		Save as template
	</Button>
	{#if saved}
		<p class="text-center text-sm text-muted-foreground">Template saved</p>
	{/if}
{/if}
