<!-- Rangliste als waagrechte Balken. Wert steht immer daneben, Farbe ist nie die einzige Angabe. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Row { key: string; label: string; value: number; text: string; color?: string; href?: string }
	let { rows, icon }: { rows: Row[]; icon?: Snippet<[string]> } = $props();
	const max = $derived(Math.max(1, ...rows.map((r) => r.value)));
</script>

<ul class="grid gap-3">
	{#each rows as r (r.key)}
		<li class="flex items-center gap-3" title="{r.label}: {r.text}">
			{#if icon}{@render icon(r.key)}{/if}
			<div class="min-w-0 flex-1">
				<div class="mb-1 flex justify-between gap-3"><span class="truncate font-semibold">{#if r.href}<a href={r.href} class="underline decoration-2 underline-offset-4">{r.label}</a>{:else}{r.label}{/if}</span><span class="figures shrink-0 font-bold">{r.text}</span></div>
				<div class="h-3 rounded-r-[4px]" style="width: max(4px, {(r.value / max) * 100}%); background: {r.color ?? 'var(--m-espresso)'}"></div>
			</div>
		</li>
	{/each}
</ul>
