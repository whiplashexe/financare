<script lang="ts">
	import { toDigits, withDots } from '#lib/format.js';

	let {
		value = $bindable(''),
		id,
		label,
		error
	}: { value?: string; id: string; label: string; error?: string } = $props();

	const input = (event: Event & { currentTarget: HTMLInputElement }) => {
		value = toDigits(event.currentTarget.value);
		event.currentTarget.value = withDots(value);
	};
</script>

<label for={id} class="flex flex-col items-center gap-2 py-4">
	<span class="text-sm text-muted-foreground">{label}</span>
	<span class="flex max-w-full items-center justify-center gap-2 text-5xl font-bold">
		<span class={value ? '' : 'text-muted-foreground'}>Rp</span>
		<input
			{id}
			inputmode="numeric"
			autocomplete="off"
			placeholder="0"
			value={withDots(value)}
			oninput={input}
			aria-invalid={!!error}
			style:width="{Math.max(withDots(value).length, 1) + 0.5}ch"
			class="min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
		/>
	</span>
	{#if error}
		<span class="text-sm text-destructive">{error}</span>
	{/if}
</label>
