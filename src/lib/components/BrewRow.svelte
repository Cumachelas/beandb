<script lang="ts">
	import { ago, num, ratioText, time } from '#lib/format.ts';
	import { METHODS, ratio } from '#lib/methods.ts';
	import type { BrewItem } from '#lib/server/repo.ts';
	import MethodIcon from './MethodIcon.svelte';
	import Stars from './Stars.svelte';

	let { brew, showProduct = false }: { brew: BrewItem; showProduct?: boolean } = $props();
	const out = $derived(METHODS[brew.method].ratioBy === 'yield' ? brew.yield : (brew.params.water as number | undefined));
	const facts = $derived([
		brew.dose && out ? `${num(brew.dose)} : ${num(out)} g` : brew.dose ? `${num(brew.dose)} g` : '',
		ratioText(ratio(brew.method, brew)),
		time(brew.time)
	].filter(Boolean));
</script>

<a href="/bruehungen/{brew.id}" class="flex gap-3 p-3">
	<span class="mt-0.5 text-leaf"><MethodIcon method={brew.method} /></span>
	<span class="min-w-0 flex-1">
		<span class="flex items-baseline justify-between gap-2">
			<span class="truncate font-semibold">{showProduct ? brew.product : METHODS[brew.method].name}</span>
			<span class="shrink-0 text-sm text-muted">{ago(brew.brewedAt)}</span>
		</span>
		<span class="flex items-center justify-between gap-2">
			<span class="figures">{facts.join('  ·  ') || 'Ohne Werte'}</span>
			{#if brew.rating}<Stars value={brew.rating} size={14} />{/if}
		</span>
		{#if brew.notes}<span class="block truncate text-sm text-muted">{brew.notes}</span>{/if}
	</span>
</a>
