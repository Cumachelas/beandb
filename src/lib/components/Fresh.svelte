<!-- Zustand einer Packung, immer mit Text und nie nur als Farbe -->
<script lang="ts">
	import { beanAge, isFrozen, type Shelf } from '#lib/format.ts';
	import { freshness, type RoastFor } from '#lib/coffee.ts';

	let { bag, roastFor, roast, at = Date.now() }: { bag: Shelf; roastFor: RoastFor | null; roast: number | null; at?: number } = $props();
	const f = $derived(freshness(beanAge(bag, at), roastFor, roast));
	const colors = { ruht: 'bg-[#8cc4f7]', top: 'bg-success', spaet: 'bg-warning', alt: 'bg-[#c9cfc3]' };
</script>

{#if isFrozen(bag, at)}
	<span class="inline-flex items-center rounded-[4px] bg-[#bfe3ff] px-2 py-0.5 text-sm font-bold text-ink">Eingefroren</span>
{:else if f}
	<span class="inline-flex items-center rounded-[4px] px-2 py-0.5 text-sm font-bold text-ink {colors[f.state]}">{f.label}</span>
{/if}
