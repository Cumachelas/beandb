<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import RecipeForm from '#lib/components/RecipeForm.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const r = $derived(data.recipe);
</script>

<Header title="Rezept bearbeiten" back="/rezepte/{r.id}" sub={METHODS[r.method].name} />
<RecipeForm method={r.method} initial={{ name: r.name, productId: r.productId, source: r.source, notes: r.notes, values: data.values }} products={data.products} grinders={data.grinders} brewers={data.brewers} />
