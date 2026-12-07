<script lang="ts">
	let {
		checked,
		labelledby,
		disabled = false,
		onchange
	}: {
		checked: boolean;
		labelledby: string;
		disabled?: boolean;
		onchange: (checked: boolean) => void;
	} = $props();
</script>

<button
	type="button"
	role="switch"
	aria-checked={checked}
	aria-labelledby={labelledby}
	{disabled}
	onclick={() => onchange(!checked)}
	class={[
		'flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-50',
		checked ? 'justify-end bg-primary' : 'justify-start bg-input'
	]}
>
	<span class="size-5 rounded-full bg-background"></span>
</button>
