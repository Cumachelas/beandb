<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import BrewForm from '#lib/components/BrewForm.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodIcon from '#lib/components/MethodIcon.svelte';
	import ProductRow from '#lib/components/ProductRow.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { ago } from '#lib/format.ts';
	import { METHOD_LIST, METHODS } from '#lib/methods.ts';

	let { data } = $props();
	let q = $state('');
	const hits = $derived(
		data.step === 'produkt'
			? data.products.filter((p) => q.toLowerCase().split(/\s+/).every((w) => `${p.name} ${p.roaster} ${p.origin ?? ''}`.toLowerCase().includes(w)))
			: []
	);
</script>

<main>
	{#if data.step === 'produkt'}
		<Header title="Welcher Kaffee?" back="/" sub={data.recipe ? `Rezept: ${data.recipe.name}` : undefined} />
		<div class="grid gap-3 pb-8">
			{#if data.products.length > 6}
				<input class="field" type="search" placeholder="Suchen" aria-label="Produkte suchen" bind:value={q} />
			{/if}
			<div class="panel rows">
				{#each hits as p (p.id)}
					<ProductRow href="/bruehen?produkt={p.id}{data.recipe ? `&rezept=${data.recipe.id}` : ''}" photo={p.photo} name={p.name} sub={p.roaster} />
				{/each}
				<a href="/produkte/neu?bruehen" class="flex items-center gap-3 p-3 font-semibold text-cherry">
					<span class="grid size-14 place-items-center rounded-lg bg-sunk"><Plus size={24} /></span> Neues Produkt
				</a>
			</div>
		</div>
	{:else if data.step === 'methode'}
		<Header title="Womit?" back="/bruehen" sub="{data.product.name}, {data.product.roaster}" />
		<div class="grid grid-cols-2 gap-3">
			{#each METHOD_LIST as m (m.id)}
				<a href="/bruehen?produkt={data.product.id}&methode={m.id}" class="panel grid aspect-square content-between p-4 active:bg-sunk">
					<span class="text-leaf"><MethodIcon method={m.id} size={56} /></span>
					<span>
						<span class="block text-lg font-bold">{m.name}</span>
						<span class="text-sm text-muted">{data.used.includes(m.id) ? 'Werte vom letzten Mal' : 'Noch nicht probiert'}</span>
					</span>
				</a>
			{/each}
		</div>
	{:else}
		{#key data.key}
			<Header title={data.product.name} back="/bruehen?produkt={data.product.id}" sub="{METHODS[data.method].name}, {data.product.roaster}" />
			<div class="grid gap-3 {data.prefill.last || data.recipes.length ? 'mb-6' : ''}">
				{#if data.prefill.last}
					<p class="text-muted">
						Letztes Mal {ago(data.prefill.last.brewedAt)}{#if data.prefill.last.rating}{' '}<Stars value={data.prefill.last.rating} size={14} />{/if}{#if data.prefill.last.notes}: <span class="text-ink">{data.prefill.last.notes}</span>{/if}
					</p>
				{/if}
				{#if data.recipes.length}
					<div>
						<span class="label" id="rezepte">Rezept</span>
						<div class="flex flex-wrap gap-2" role="group" aria-labelledby="rezepte">
							{#each data.recipes as r (r.id)}
								{const on = $derived(r.id === data.recipeId)}
								<a class="chip" aria-current={on ? 'page' : undefined} data-sveltekit-replacestate data-sveltekit-noscroll
									href="/bruehen?produkt={data.product.id}&methode={data.method}{on ? '' : `&rezept=${r.id}`}">{r.name}</a>
							{/each}
						</div>
					</div>
				{/if}
			</div>
			<BrewForm method={data.method} productId={data.product.id} recipeId={data.recipeId} grinders={data.grinders} target={data.prefill.target}
				draftKey="beandb:entwurf:{data.user!.id}:{data.product.id}:{data.method}:{data.recipeId ?? ''}"
				initial={{ values: data.prefill.values, roastDate: data.prefill.roastDate, rating: null, notes: null, photoIds: [], brewedAt: null }} />
		{/key}
	{/if}
</main>
