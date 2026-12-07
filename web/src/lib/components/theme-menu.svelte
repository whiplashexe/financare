<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { mode, resetMode, setMode, userPrefersMode } from 'mode-watcher';

	const select = (value: string) => {
		if (value === 'light' || value === 'dark') setMode(value);
		else resetMode();
	};
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="icon" aria-label="Change theme">
				{#if mode.current === 'dark'}
					<Moon />
				{:else}
					<Sun />
				{/if}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-40">
		<DropdownMenu.RadioGroup value={userPrefersMode.current} onValueChange={select}>
			<DropdownMenu.RadioItem value="light">
				<Sun />
				Light
			</DropdownMenu.RadioItem>
			<DropdownMenu.RadioItem value="dark">
				<Moon />
				Dark
			</DropdownMenu.RadioItem>
			<DropdownMenu.RadioItem value="system">
				<Monitor />
				System
			</DropdownMenu.RadioItem>
		</DropdownMenu.RadioGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
