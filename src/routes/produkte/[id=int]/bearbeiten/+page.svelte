<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import ProductForm from '#lib/components/ProductForm.svelte';

	let { data } = $props();
</script>

<Header title="Produkt bearbeiten" back="/produkte/{data.product.id}" />
<ProductForm initial={data.product} roasters={data.roasters} />
