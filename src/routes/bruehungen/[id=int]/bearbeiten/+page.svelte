<script lang="ts">
	import BrewForm from '#lib/components/BrewForm.svelte';
	import Header from '#lib/components/Header.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const b = $derived(data.brew);
</script>

<Header title="Brühung bearbeiten" back="/bruehungen/{b.id}" sub="{METHODS[b.method].name}, {b.product}" />
<BrewForm method={b.method} productId={b.productId} recipeId={b.recipeId} grinders={data.grinders} brewers={data.brewers} bags={data.bags} labelFlavors={data.flavors} settings={data.user!.settings} waters={data.waters}
	initial={{ values: data.values, bagId: b.bagId, rating: b.rating, balance: b.balance, strength: b.strength, uneven: b.uneven, taste: b.taste, flavors: b.flavors, notes: b.notes, photoIds: b.photoIds, brewedAt: b.brewedAt }} />
