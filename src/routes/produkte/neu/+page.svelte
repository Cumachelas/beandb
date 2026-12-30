<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import ProductForm from '#lib/components/ProductForm.svelte';

	let { data } = $props();
</script>

<Header title="Neuer Kaffee" back="/produkte" />
<ProductForm roasters={data.roasters} roaster={data.roaster} link={data.link} label={data.thenBrew ? 'Speichern und brühen' : 'Kaffee speichern'} />
