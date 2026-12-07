<script lang="ts">
	import { page } from '$app/state';
	import CategoryForm from '#lib/components/profile/category-form.svelte';
</script>

<svelte:head>
	<title>New category · Financare</title>
</svelte:head>

<CategoryForm initialType={page.url.searchParams.get('type') === 'INCOME' ? 'INCOME' : 'OUTCOME'} />
