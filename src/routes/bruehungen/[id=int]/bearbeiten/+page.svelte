<script lang="ts">
	import BrewForm from '#lib/components/BrewForm.svelte';
	import Header from '#lib/components/Header.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const b = $derived(data.brew);
</script>

<Header title="Brühung bearbeiten" back="/bruehungen/{b.id}" sub="{METHODS[b.method].name}, {b.product}{b.mine ? '' : `, von ${b.by}`}" />
<BrewForm method={b.method} productId={b.productId} recipeId={b.recipeId} grinders={data.grinders} brewers={data.brewers} bags={data.bags} cups={data.cups} labelFlavors={data.flavors} settings={data.user!.settings} waters={data.waters} foreign={!b.mine}
	initial={{ values: data.values, bagId: b.bagId, cupId: b.cupId, rating: b.rating, taste: b.taste, private: b.private, flavors: b.flavors, notes: b.notes, photoIds: b.photoIds, brewedAt: b.brewedAt }} />
