<script lang="ts">
	let { label, tone = 'mute' }: { label: string; tone?: 'warn' | 'good' | 'mute' } = $props();

	const TONES = { warn: 'bg-amber-500/20', good: 'bg-emerald-500/20', mute: 'bg-muted' };
</script>

<span class={['shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', TONES[tone]]}>{label}</span>
