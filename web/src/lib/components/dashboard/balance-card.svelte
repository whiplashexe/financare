<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatMoney } from '#lib/format.js';
	import { ArrowDataTransferDiagonalFreeIcons, Plus } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	let { total, hidden }: { total: number; hidden: boolean } = $props();
</script>

<Card.Root class="justify-between">
	<Card.Header>
		<Card.Description>Total Balance</Card.Description>
		<Card.Title class="text-3xl font-bold">{formatMoney({ amount: total, hidden })}</Card.Title>
	</Card.Header>
	<Card.Content class="flex gap-2">
		<Button class="flex-1" href={resolve('/(app)/transactions/new')}>
			<HugeiconsIcon icon={Plus} size={18} />
			Transaction
		</Button>
		<Button
			variant="secondary"
			class="flex-1"
			href={`${resolve('/(app)/transactions/new')}?type=TRANSFER`}
		>
			<HugeiconsIcon icon={ArrowDataTransferDiagonalFreeIcons} size={18} />
			Transfers
		</Button>
	</Card.Content>
</Card.Root>
