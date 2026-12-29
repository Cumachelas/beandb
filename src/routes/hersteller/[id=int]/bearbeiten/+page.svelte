<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import RoasterForm from '#lib/components/RoasterForm.svelte';

	let { data } = $props();
</script>

<Header title="Hersteller bearbeiten" back="/hersteller/{data.roaster.id}" />
<RoasterForm roaster={data.roaster} />
