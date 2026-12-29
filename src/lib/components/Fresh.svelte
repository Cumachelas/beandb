<!-- Zustand einer Packung, immer mit Text und nie nur als Farbe -->
<script lang="ts">
	import { beanAge } from '#lib/format.ts';
	import { freshness, type RoastFor } from '#lib/coffee.ts';

	let { roastDate, frozen = false, roastFor, roast, at = Date.now() }: { roastDate: string | null; frozen?: boolean; roastFor: RoastFor | null; roast: number | null; at?: number } = $props();
	const f = $derived(freshness(beanAge(roastDate, at), roastFor, roast));
	const colors = { ruht: 'bg-[#8cc4f7]', top: 'bg-success', spaet: 'bg-warning', alt: 'bg-[#c9cfc3]' };
</script>

{#if frozen}
	<span class="inline-flex items-center rounded-[4px] bg-[#bfe3ff] px-2 py-0.5 text-sm font-bold text-ink">Eingefroren</span>
{:else if f}
	<span class="inline-flex items-center rounded-[4px] px-2 py-0.5 text-sm font-bold text-ink {colors[f.state]}">{f.label}</span>
{/if}
