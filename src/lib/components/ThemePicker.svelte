<script lang="ts">
	import Monitor from '@lucide/svelte/icons/monitor';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import type { Theme } from '#lib/settings.ts';

	let { value, onpick }: { value: Theme; onpick: (theme: Theme) => void } = $props();
	const themes = [{ id: 'dark', name: 'Dunkel', icon: Moon }, { id: 'light', name: 'Hell', icon: Sun }, { id: 'system', name: 'System', icon: Monitor }] as const;
</script>

<div class="grid grid-cols-3 gap-2" role="group" aria-label="Aussehen">
	{#each themes as t (t.id)}<button type="button" class="chip min-h-20 flex-col gap-1.5" aria-pressed={value === t.id} onclick={() => onpick(t.id)}><t.icon size={24} strokeWidth={2.5} />{t.name}</button>{/each}
</div>
