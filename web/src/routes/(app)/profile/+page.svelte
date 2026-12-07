<script lang="ts">
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import LogOut from '@lucide/svelte/icons/log-out';
</script>

<svelte:head>
	<title>Profile · Financare</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<h1 class="text-xl font-bold">Profile</h1>
	<Card.Root>
		<Card.Header>
			<Card.Title>{auth.user?.name}</Card.Title>
			<Card.Description>{auth.user?.email}</Card.Description>
		</Card.Header>
		<Card.Content>
			<Button variant="outline" onclick={() => auth.signOut()}>
				<LogOut />
				Sign out
			</Button>
		</Card.Content>
	</Card.Root>
</div>
