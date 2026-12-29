<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import MethodIcon from '#lib/components/MethodIcon.svelte';
	import RecipeForm from '#lib/components/RecipeForm.svelte';
	import { METHOD_LIST, METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const methods = $derived(METHOD_LIST.filter((m) => data.user!.settings.methods.includes(m.id)));
</script>

{#if data.method}
	<Header title="Neues Rezept" back={data.back} sub={METHODS[data.method].name} />
	{#key data.method}<RecipeForm method={data.method} initial={data.initial} products={data.products} grinders={data.grinders} brewers={data.brewers} />{/key}
{:else}
	<Header title="Rezept wofür?" back="/rezepte" />
	<div class="grid grid-cols-2 gap-3">
		{#each methods as m (m.id)}
			<a href="/rezepte/neu?methode={m.id}" class="lift flex min-h-36 flex-col justify-between rounded-brutalist border-2 border-foreground p-4 text-ink" style="background: var(--m-{m.id})">
				<MethodIcon method={m.id} size={46} /><span class="display text-2xl">{m.name}</span>
			</a>
		{/each}
	</div>
{/if}
