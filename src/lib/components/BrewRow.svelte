<script lang="ts">
	import Lock from '@lucide/svelte/icons/lock';
	import { ago, clock, num, ratioText, time } from '#lib/format.ts';
	import { METHODS, ratio } from '#lib/methods.ts';
	import type { BrewItem } from '#lib/server/repo.ts';
	import MethodBadge from './MethodBadge.svelte';
	import Stars from './Stars.svelte';

	let { brew, showProduct = false, showBy = false, showTime = false }: { brew: BrewItem; showProduct?: boolean; showBy?: boolean; /** Uhrzeit statt Tag, wenn die Liste schon nach Tagen geordnet ist */ showTime?: boolean } = $props();
	const out = $derived(METHODS[brew.method].ratioBy === 'yield' ? brew.yield : (brew.params.water as number | undefined));
	const facts = $derived([
		brew.dose && out ? `${num(brew.dose)} : ${num(out)} g` : brew.dose ? `${num(brew.dose)} g` : '',
		ratioText(ratio(brew.method, brew)),
		time(brew.time)
	].filter(Boolean));
</script>

<a href="/bruehungen/{brew.id}" class="flex gap-3 p-3 active:bg-muted">
	<MethodBadge method={brew.method} size={42} />
	<span class="min-w-0 flex-1">
		<span class="flex items-baseline justify-between gap-2">
			<span class="truncate font-extrabold">{showProduct ? brew.product : METHODS[brew.method].name}</span>
			<span class="shrink-0 text-sm text-muted-foreground">{#if brew.private}<Lock size={14} strokeWidth={2.75} class="mr-1 inline align-[-2px]" aria-label="Privat" />{/if}{showBy ? brew.by : showTime ? clock(brew.brewedAt) : ago(brew.brewedAt)}</span>
		</span>
		<span class="flex items-center justify-between gap-2">
			<span class="figures font-medium">{facts.join('  ·  ') || 'Ohne Werte'}</span>
			{#if brew.rating}<Stars value={brew.rating} size={14} />{/if}
		</span>
		{#if brew.notes}<span class="block truncate text-sm text-muted-foreground">{brew.notes}</span>{/if}
	</span>
</a>
