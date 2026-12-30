<!-- Bewertung zum Lesen, gleich aufgebaut wie beim Eingeben -->
<script lang="ts">
	import { TASTE, type TasteScores } from '#lib/advice.ts';

	let { taste }: { taste: TasteScores } = $props();
</script>

<dl class="panel grid gap-3 p-4">
	{#each TASTE.filter((t) => taste[t.key]) as t (t.key)}
		{const v = $derived(taste[t.key]!)}
		<div class="grid grid-cols-[5.5rem_1fr_5rem] items-center gap-3">
			<dt class="font-semibold">{t.label}</dt>
			<dd class="order-last text-right text-sm font-bold">{t.words[v - 1]}<span class="sr-only">, {v} von 5</span></dd>
			<div class="grid grid-cols-5 gap-1" aria-hidden="true">{#each [1, 2, 3, 4, 5] as n (n)}<span class="h-4 rounded-[3px] border-2 {n <= v ? 'border-foreground bg-secondary' : 'border-border bg-muted'}"></span>{/each}</div>
		</div>
	{/each}
</dl>
