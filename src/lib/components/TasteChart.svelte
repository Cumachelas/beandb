<!-- Fünf Skalen untereinander: genauer ablesbar als ein Netz -->
<script lang="ts">
	import { TASTE, type TasteScores } from '#lib/advice.ts';

	let { taste }: { taste: TasteScores } = $props();
</script>

<dl class="panel grid gap-3 p-4">
	{#each TASTE.filter((t) => taste[t.key]) as t (t.key)}
		<div class="grid grid-cols-[6rem_1fr_1.5rem] items-center gap-3">
			<dt class="font-semibold">{t.label}</dt>
			<dd class="order-last figures text-right text-lg font-black">{taste[t.key]}</dd>
			<div class="grid grid-cols-5 gap-1" aria-hidden="true">{#each [1, 2, 3, 4, 5] as n (n)}<span class="h-4 rounded-[3px] {n <= taste[t.key]! ? 'bg-secondary' : 'bg-muted'} border-2 {n <= taste[t.key]! ? 'border-foreground' : 'border-border'}"></span>{/each}</div>
		</div>
	{/each}
</dl>
