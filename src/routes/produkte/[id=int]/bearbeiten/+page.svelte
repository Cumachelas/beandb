<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import ProductForm from '#lib/components/ProductForm.svelte';

	let { data } = $props();
</script>

<Header title="Kaffee bearbeiten" back="/produkte/{data.product.id}" />
<ProductForm product={data.product} roasters={data.roasters} />
