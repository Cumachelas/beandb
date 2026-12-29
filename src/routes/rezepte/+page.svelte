<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Header from '#lib/components/Header.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';
	import { METHOD_LIST } from '#lib/methods.ts';

	let { data } = $props();
	const groups = $derived(METHOD_LIST.map((m) => ({ m, items: data.recipes.filter((r) => r.method === m.id) })).filter((g) => g.items.length));
</script>

<main class="grid gap-6">
	<Header title="Rezepte"><a class="btn btn-primary" href="/rezepte/neu"><Plus size={20} /> Neu</a></Header>
	{#each groups as { m, items } (m.id)}
		<section>
			<h2 class="mb-2">{m.name}</h2>
			<div class="panel rows">{#each items as r (r.id)}<RecipeRow recipe={r} />{/each}</div>
		</section>
	{:else}
		<p class="text-muted">Noch kein Rezept. Du kannst auch eine gute Brühung öffnen und als Rezept speichern.</p>
	{/each}
</main>
