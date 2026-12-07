<script lang="ts">
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';

	let initials = $derived(
		(auth.user?.name ?? '')
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => word.charAt(0).toUpperCase())
			.join('')
	);
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} size="icon" class="rounded-full font-semibold" aria-label="Profile">
				{initials}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-64">
		<div class="flex flex-col px-3 py-2">
			<p class="truncate font-semibold">{auth.user?.name}</p>
			<p class="truncate text-sm text-muted-foreground">{auth.user?.email}</p>
		</div>
	</DropdownMenu.Content>
</DropdownMenu.Root>
