<script lang="ts">
	import CupForm from '#lib/components/CupForm.svelte';
	import Header from '#lib/components/Header.svelte';

	let { data } = $props();
</script>

<Header title="Tasse bearbeiten" back="/tassen/{data.cup.id}" />
<CupForm cup={data.cup} />
