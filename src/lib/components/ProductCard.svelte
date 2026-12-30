<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Heart from '@lucide/svelte/icons/heart';
	import { originsText, processText, roastForName, runsLow } from '#lib/coffee.ts';
	import { num } from '#lib/format.ts';
	import type { ProductItem } from '#lib/server/repo.ts';
	import CoffeeArt from './CoffeeArt.svelte';
	import Fresh from './Fresh.svelte';

	let { product: p, href = `/produkte/${p.id}`, showBag = false }: { product: ProductItem; href?: string; showBag?: boolean } = $props();
	const left = $derived(p.bag?.weight ? Math.max(0, p.bag.weight - p.bag.used) : null);
	const low = $derived(p.bag ? runsLow(p.bag) : false);
	const facts = $derived([originsText(p.origins), processText(p.origins)].filter(Boolean).join(', '));
</script>

<a {href} class="panel lift flex h-full flex-col overflow-hidden">
	<span class="relative block border-b-2 border-foreground">
		<CoffeeArt photo={p.photo} id={p.id} roaster={p.roaster} name={p.name} class="aspect-square w-full" />
		{#if p.favorite || p.wish}
			<span class="absolute top-2 right-2 grid size-8 place-items-center rounded-full border-2 border-ink bg-white text-ink">
				{#if p.favorite}<Heart size={16} strokeWidth={2.75} fill="#ff6347" aria-label="Favorit" />{:else}<Bookmark size={16} strokeWidth={2.75} fill="#ffd23f" aria-label="Auf der Wunschliste" />{/if}
			</span>
		{/if}
		{#if p.roastFor}<span class="absolute bottom-2 left-2 rounded-[4px] border-2 border-ink bg-white px-1.5 text-sm font-extrabold text-ink">{roastForName(p.roastFor)}</span>{/if}
	</span>
	<span class="flex flex-1 flex-col gap-0.5 p-3">
		<span class="line-clamp-2 leading-tight font-extrabold">{p.name}</span>
		<span class="truncate text-sm text-muted-foreground">{p.roaster}</span>
		{#if facts && !showBag}<span class="truncate text-sm">{facts}</span>{/if}
		<span class="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-2">
			{#if p.bag}<Fresh bag={p.bag} roastFor={p.roastFor} roast={p.roast} />{/if}
			{#if p.rating && !showBag}<span class="figures text-sm font-bold"><span class="text-cherry">★</span> {num(Math.round(p.rating * 10) / 10)}</span>{/if}
		</span>
		{#if showBag && left != null && p.bag?.weight}
			<span class="figures mt-1 text-sm font-semibold {low ? 'text-cherry' : ''}">{left < 1 ? 'rechnerisch leer' : `${low ? 'nur ' : ''}noch ${num(Math.round(left))} g`}</span>
			<span class="block h-2.5 overflow-hidden rounded-full border-2 border-foreground"><span class="block h-full {low ? 'bg-primary' : 'bg-foreground'}" style="width: {(left / p.bag.weight) * 100}%"></span></span>
		{/if}
	</span>
</a>
