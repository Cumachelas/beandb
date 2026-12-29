<script lang="ts">
	import { goto } from '$app/navigation';
	import BrewRow from '#lib/components/BrewRow.svelte';
	import CoffeeArt from '#lib/components/CoffeeArt.svelte';
	import Header from '#lib/components/Header.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';
	import RoasterMark from '#lib/components/RoasterMark.svelte';
	import { originsText } from '#lib/coffee.ts';

	let { data } = $props();
	let wait: ReturnType<typeof setTimeout>;
	const total = $derived(data.hits ? data.hits.products.length + data.hits.roasters.length + data.hits.recipes.length + data.hits.brews.length : 0);
	const ideas = ['Äthiopien', 'Natural', 'Gesha', 'Schokolade', 'V60'];
</script>

<Header title="Suche" back="/" />
<!-- svelte-ignore a11y_autofocus -->
<input type="search" class="field mb-6 min-h-14 text-lg" aria-label="Suchen" placeholder="Kaffee, Land, Aroma, Notiz …" autofocus value={data.q}
	oninput={(e) => { const v = e.currentTarget.value; clearTimeout(wait); wait = setTimeout(() => void goto(`/suche?q=${encodeURIComponent(v)}`, { replace: true, reset: false }), 200); }} />
{#if !data.hits}
	<div class="flex flex-wrap gap-2">{#each ideas as i (i)}<a class="chip" href="/suche?q={encodeURIComponent(i)}">{i}</a>{/each}</div>
{:else if !total}
	<p class="text-muted-foreground">Nichts zu „{data.q}“ gefunden.</p>
{:else}
	<div class="grid gap-7">
		{#if data.hits.products.length}<section><h2 class="mb-3">Kaffees</h2><div class="panel rows overflow-hidden">{#each data.hits.products as p (p.id)}<a href="/produkte/{p.id}" class="flex items-center gap-3 p-2.5 active:bg-muted"><CoffeeArt photo={p.photo} id={p.id} roaster={p.roaster} name={p.name} class="size-14 shrink-0 rounded-brutalist border-2 border-foreground" /><span class="min-w-0"><span class="block truncate font-extrabold">{p.name}</span><span class="block truncate text-sm text-muted-foreground">{[p.roaster, originsText(p.origins)].filter(Boolean).join(', ')}</span></span></a>{/each}</div></section>{/if}
		{#if data.hits.roasters.length}<section><h2 class="mb-3">Hersteller</h2><div class="panel rows overflow-hidden">{#each data.hits.roasters as r (r.id)}<a href="/hersteller/{r.id}" class="flex items-center gap-3 p-2.5 active:bg-muted"><RoasterMark photo={r.photo} name={r.name} size={44} /><span class="font-extrabold">{r.name}</span></a>{/each}</div></section>{/if}
		{#if data.hits.recipes.length}<section><h2 class="mb-3">Rezepte</h2><div class="panel rows overflow-hidden">{#each data.hits.recipes as r (r.id)}<RecipeRow recipe={r} href="/rezepte/{r.id}" />{/each}</div></section>{/if}
		{#if data.hits.brews.length}<section><h2 class="mb-3">Brühungen</h2><div class="panel rows overflow-hidden">{#each data.hits.brews as b (b.id)}<BrewRow brew={b} showProduct />{/each}</div></section>{/if}
	</div>
{/if}
