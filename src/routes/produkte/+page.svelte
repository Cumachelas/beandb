<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Header from '#lib/components/Header.svelte';
	import ProductRow from '#lib/components/ProductRow.svelte';

	let { data } = $props();
	let q = $state('');
	const hits = $derived(data.products.filter((p) =>
		q.toLowerCase().split(/\s+/).every((w) => [p.name, p.roaster, p.origin, p.process, p.aromas].join(' ').toLowerCase().includes(w))));
</script>

<main>
	<Header title="Produkte">
		<a class="btn btn-primary" href="/produkte/neu"><Plus size={20} /> Neu</a>
	</Header>
	{#if data.products.length}
		<input class="field mb-4" type="search" placeholder="Name, Hersteller, Herkunft, Aroma" aria-label="Produkte suchen" bind:value={q} />
		{#if hits.length}
			<div class="panel rows">
				{#each hits as p (p.id)}
					<ProductRow href="/produkte/{p.id}" photo={p.photo} name={p.name} sub={[p.roaster, p.origin].filter(Boolean).join(', ')} />
				{/each}
			</div>
		{:else}<p class="text-muted">Nichts gefunden für „{q}“.</p>{/if}
	{:else}
		<p class="text-muted">Noch kein Produkt. Mit „Neu“ fotografierst du die erste Packung.</p>
	{/if}
</main>
