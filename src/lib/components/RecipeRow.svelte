<script lang="ts">
	import { num, ratioText, time } from '#lib/format.ts';
	import { ratio, type BrewValues, type MethodId } from '#lib/methods.ts';
	import MethodBadge from './MethodBadge.svelte';

	interface Item extends Pick<BrewValues, 'dose' | 'yield' | 'time' | 'params'> { name: string; method: MethodId }
	let { recipe, href, sub }: { recipe: Item; href: string; sub?: string | null } = $props();
	const facts = $derived([recipe.dose ? `${num(recipe.dose)} g` : '', ratioText(ratio(recipe.method, recipe)), time(recipe.time)].filter(Boolean));
</script>

<a {href} class="flex items-center gap-3 p-3 active:bg-muted">
	<MethodBadge method={recipe.method} size={42} />
	<span class="min-w-0 flex-1">
		<span class="block truncate font-extrabold">{recipe.name}</span>
		<span class="figures block font-medium">{facts.join('  ·  ') || 'Ohne Werte'}</span>
		{#if sub}<span class="block truncate text-sm text-muted-foreground">{sub}</span>{/if}
	</span>
</a>
