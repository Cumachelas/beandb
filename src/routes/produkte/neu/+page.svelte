<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import ProductForm from '#lib/components/ProductForm.svelte';

	let { data } = $props();
</script>

<Header title="Neues Produkt" back={data.thenBrew ? '/bruehen' : '/produkte'} />
<ProductForm initial={{ roaster: data.roaster }} roasters={data.roasters} label={data.thenBrew ? 'Speichern und brühen' : 'Speichern'} />
