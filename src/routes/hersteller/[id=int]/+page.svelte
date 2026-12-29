<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Header from '#lib/components/Header.svelte';
	import ProductRow from '#lib/components/ProductRow.svelte';

	let { data } = $props();
	const r = $derived(data.roaster);
</script>

<main class="grid gap-6">
	<div>
		<Header title={r.name} back="/hersteller" sub={r.location ?? undefined}>
			<a href="/hersteller/{r.id}/bearbeiten" aria-label="Bearbeiten" class="grid size-11 place-items-center rounded-full bg-sunk"><Pencil size={20} /></a>
		</Header>
		{#if r.website}<a class="font-semibold break-all text-cherry" href={r.website} target="_blank" rel="noreferrer">{new URL(r.website).host}</a>{/if}
	</div>
	{#if r.photoIds[0]}<img src="/fotos/{r.photoIds[0]}" alt="Logo von {r.name}" class="max-h-40 justify-self-start rounded-xl" />{/if}
	{#if r.notes}<p class="whitespace-pre-line">{r.notes}</p>{/if}
	<section>
		<div class="mb-3 flex items-center justify-between">
			<h2>Produkte</h2>
			<a class="btn" href="/produkte/neu?hersteller={r.id}">Neues Produkt</a>
		</div>
		{#if data.products.length}
			<div class="panel rows">
				{#each data.products as p (p.id)}<ProductRow href="/produkte/{p.id}" photo={p.photo} name={p.name} sub={p.origin ?? ''} />{/each}
			</div>
		{:else}<p class="text-muted">Noch keine.</p>{/if}
	</section>
	<DeleteButton label="Hersteller löschen" question="{r.name} endgültig löschen?" />
</main>
