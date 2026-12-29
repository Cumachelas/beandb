<script lang="ts">
	import BrewForm from '#lib/components/BrewForm.svelte';
	import Header from '#lib/components/Header.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const b = $derived(data.brew);
</script>

<Header title={b.product} back="/bruehungen/{b.id}" sub={METHODS[b.method].name} />
<BrewForm method={b.method} productId={b.productId} grinders={data.grinders}
	initial={{ values: data.values, roastDate: b.roastDate, rating: b.rating, notes: b.notes, photoIds: b.photoIds, brewedAt: b.brewedAt }} />
