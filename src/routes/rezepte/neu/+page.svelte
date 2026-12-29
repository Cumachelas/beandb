<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import MethodIcon from '#lib/components/MethodIcon.svelte';
	import RecipeForm from '#lib/components/RecipeForm.svelte';
	import { METHOD_LIST, METHODS } from '#lib/methods.ts';

	let { data } = $props();
</script>

{#if data.method}
	<Header title="Neues Rezept" back={data.back} sub={METHODS[data.method].name} />
	<RecipeForm method={data.method} initial={data.initial} products={data.products} grinders={data.grinders} />
{:else}
	<Header title="Rezept wofür?" back="/rezepte" />
	<div class="grid grid-cols-2 gap-3">
		{#each METHOD_LIST as m (m.id)}
			<a href="/rezepte/neu?methode={m.id}" class="panel grid aspect-square content-between p-4 active:bg-sunk">
				<span class="text-leaf"><MethodIcon method={m.id} size={56} /></span>
				<span class="text-lg font-bold">{m.name}</span>
			</a>
		{/each}
	</div>
{/if}
