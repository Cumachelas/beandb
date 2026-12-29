<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Header from '#lib/components/Header.svelte';
	import ValueList from '#lib/components/ValueList.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const r = $derived(data.recipe);
</script>

<main class="grid gap-5">
	<div>
		<Header title={r.name} back="/rezepte" sub={METHODS[r.method].name}>
			<a href="/rezepte/{r.id}/bearbeiten" aria-label="Bearbeiten" class="grid size-11 place-items-center rounded-full bg-sunk"><Pencil size={20} /></a>
		</Header>
		{#if r.product}<p>Für <a class="font-semibold text-cherry" href="/produkte/{r.productId}">{r.product}</a></p>{/if}
	</div>
	{#if r.notes}<p class="whitespace-pre-line">{r.notes}</p>{/if}
	<ValueList method={r.method} values={r} grinder={r.grinder} />
	<div class="flex flex-wrap gap-3">
		<a class="btn btn-primary" href="/bruehen?rezept={r.id}">Damit brühen</a>
		<DeleteButton question="Rezept „{r.name}“ endgültig löschen? Deine Brühungen bleiben erhalten." />
	</div>
</main>
