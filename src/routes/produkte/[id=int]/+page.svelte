<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import BrewRow from '#lib/components/BrewRow.svelte';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Gallery from '#lib/components/Gallery.svelte';
	import Header from '#lib/components/Header.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';

	let { data } = $props();
	const p = $derived(data.product);
	const facts = $derived([['Herkunft', p.origin], ['Varietät', p.variety], ['Aufbereitung', p.process], ['Röstgrad', p.roastLevel], ['Aromen', p.aromas]].filter(([, v]) => v));
	// Liste ist nach Datum sortiert, bei Gleichstand gewinnt also die neueste
	const best = $derived(data.brews.reduce<(typeof data.brews)[number] | null>((a, b) => ((b.rating ?? 0) > (a?.rating ?? 0) ? b : a), null));
</script>

<main class="grid gap-6">
	<div>
		<Header title={p.name} back="/produkte">
			<a href="/produkte/{p.id}/bearbeiten" aria-label="Bearbeiten" class="grid size-11 place-items-center rounded-full bg-sunk"><Pencil size={20} /></a>
		</Header>
		<a href="/hersteller/{p.roasterId}" class="font-semibold text-cherry">{p.roaster}</a>
	</div>
	<Gallery ids={p.photoIds} alt={p.name} />
	<a class="btn btn-primary" href="/bruehen?produkt={p.id}">Brühen</a>
	{#if facts.length}
		<dl class="panel rows">
			{#each facts as [k, v] (k)}
				<div class="flex justify-between gap-4 px-4 py-2.5"><dt class="text-muted">{k}</dt><dd class="text-right font-semibold">{v}</dd></div>
			{/each}
		</dl>
	{/if}
	{#if p.notes}<p class="whitespace-pre-line">{p.notes}</p>{/if}

	{#if best && data.brews.length > 1}
		<section><h2 class="mb-2">Deine beste</h2><div class="panel"><BrewRow brew={best} /></div></section>
	{/if}
	{#if data.recipes.length}
		<section><h2 class="mb-2">Rezepte</h2><div class="panel rows">{#each data.recipes as r (r.id)}<RecipeRow recipe={r} />{/each}</div></section>
	{/if}
	<section>
		<h2 class="mb-2">Deine Brühungen</h2>
		{#if data.brews.length}
			<div class="panel rows">{#each data.brews as b (b.id)}<BrewRow brew={b} />{/each}</div>
		{:else}<p class="text-muted">Noch keine.</p>{/if}
	</section>
	<DeleteButton label="Produkt löschen" question="{p.name} mit allen Fotos endgültig löschen?" />
</main>
