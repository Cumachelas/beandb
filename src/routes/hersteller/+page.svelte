<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Header from '#lib/components/Header.svelte';
	import ProductRow from '#lib/components/ProductRow.svelte';

	let { data } = $props();
</script>

<main>
	<Header title="Hersteller" back="/mehr"><a class="btn btn-primary" href="/hersteller/neu"><Plus size={20} /> Neu</a></Header>
	{#if data.roasters.length}
		<div class="panel rows">
			{#each data.roasters as r (r.id)}
				<ProductRow href="/hersteller/{r.id}" photo={r.photo} name={r.name} sub={[r.location, r.products === 1 ? '1 Produkt' : `${r.products} Produkte`].filter(Boolean).join(', ')} />
			{/each}
		</div>
	{:else}<p class="text-muted">Noch kein Hersteller. Sie entstehen auch automatisch, wenn du ein Produkt erfasst.</p>{/if}
</main>
