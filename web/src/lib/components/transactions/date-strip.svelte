<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { onMount } from 'svelte';

	let {
		days,
		selected = $bindable(),
		today,
		marked
	}: {
		days: { key: string; weekday: string; date: number }[];
		selected: string;
		today: string;
		marked: Set<string>;
	} = $props();

	let track = $state<HTMLDivElement>();

	const center = (behavior: ScrollBehavior) => {
		const item = track?.querySelector<HTMLElement>(`[data-key="${selected}"]`);
		if (!track || !item) return;
		const left = item.offsetLeft - track.offsetLeft - (track.clientWidth - item.clientWidth) / 2;
		track.scrollTo({ left, behavior });
	};

	const step = (offset: number) => {
		const index = days.findIndex((day) => day.key === selected) + offset;
		const day = days[index];
		if (!day) return;
		selected = day.key;
		requestAnimationFrame(() => center('smooth'));
	};

	onMount(() => center('instant'));
</script>

<div class="flex items-center gap-2">
	<Button variant="ghost" size="icon" onclick={() => step(-1)} aria-label="Previous day">
		<ChevronLeft />
	</Button>
	<div
		bind:this={track}
		class="flex min-w-0 flex-1 gap-2 overflow-x-auto mask-x-from-[calc(100%-3rem)] [scrollbar-width:none]"
	>
		{#each days as day (day.key)}
			{@const active = day.key === selected}
			<button
				type="button"
				data-key={day.key}
				aria-pressed={active}
				aria-label={`${day.weekday} ${day.date}`}
				onclick={() => (selected = day.key)}
				class={[
					'flex w-14 shrink-0 flex-col items-center gap-1 rounded-2xl border py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
					active
						? 'border-primary bg-primary text-primary-foreground'
						: day.key === today
							? 'border-foreground hover:bg-muted'
							: 'hover:bg-muted'
				]}
			>
				<span class="text-xs opacity-60">{day.weekday}</span>
				<span class="text-lg font-bold">{day.date}</span>
				<span
					class={[
						'size-1.5 rounded-full',
						marked.has(day.key) && (active ? 'bg-primary-foreground' : 'bg-primary')
					]}
				></span>
			</button>
		{/each}
	</div>
	<Button variant="ghost" size="icon" onclick={() => step(1)} aria-label="Next day">
		<ChevronRight />
	</Button>
</div>
