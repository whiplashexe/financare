<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { auth } from '#lib/auth.svelte.js';
</script>

<main class="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
	<h1 class="text-2xl font-semibold">Hello, {auth.user?.name}</h1>
	<p class="text-muted-foreground">{auth.user?.email}</p>
	<Button variant="outline" onclick={() => auth.signOut()}>Sign out</Button>
</main>
