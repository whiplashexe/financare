<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';

	let {
		value = $bindable(''),
		id,
		placeholder,
		autocomplete,
		invalid = false
	}: {
		value?: string;
		id: string;
		placeholder?: string;
		autocomplete?: 'current-password' | 'new-password';
		invalid?: boolean;
	} = $props();

	let visible = $state(false);
</script>

<div class="flex gap-2">
	<Input
		{id}
		{placeholder}
		{autocomplete}
		type={visible ? 'text' : 'password'}
		bind:value
		aria-invalid={invalid}
		class="flex-1"
	/>
	<Button
		type="button"
		variant="outline"
		size="icon"
		onclick={() => (visible = !visible)}
		aria-label={visible ? 'Hide password' : 'Show password'}
	>
		{#if visible}
			<EyeOff />
		{:else}
			<Eye />
		{/if}
	</Button>
</div>
