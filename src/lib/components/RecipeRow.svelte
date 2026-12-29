<script lang="ts">
	import { num, ratioText, time } from '#lib/format.ts';
	import { METHODS, ratio } from '#lib/methods.ts';
	import type { RecipeItem } from '#lib/server/repo.ts';
	import MethodIcon from './MethodIcon.svelte';

	let { recipe: r }: { recipe: RecipeItem } = $props();
	const facts = $derived([r.dose ? `${num(r.dose)} g` : '', ratioText(ratio(r.method, r)), time(r.time), r.product ?? ''].filter(Boolean).join('  ·  '));
</script>

<a href="/rezepte/{r.id}" class="flex gap-3 p-3">
	<span class="mt-0.5 text-leaf"><MethodIcon method={r.method} /></span>
	<span class="min-w-0">
		<span class="block truncate font-semibold">{r.name}</span>
		<span class="figures block truncate text-muted">{facts || METHODS[r.method].name}</span>
	</span>
</a>
