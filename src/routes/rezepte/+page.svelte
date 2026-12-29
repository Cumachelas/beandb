<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Btn from '#lib/components/Btn.svelte';
	import Header from '#lib/components/Header.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';
	import { num } from '#lib/format.ts';
	import { METHOD_LIST, METHODS, type MethodId } from '#lib/methods.ts';

	let { data } = $props();
	let method = $state<MethodId | ''>('');
	const present = $derived(METHOD_LIST.filter((m) => data.recipes.some((r) => r.method === m.id) || data.classics.some((c) => c.method === m.id)));
	const own = $derived(data.recipes.filter((r) => !method || r.method === method));
	const classics = $derived(data.classics.filter((c) => !method || c.method === method));
	const sub = (r: (typeof data.recipes)[number]) =>
		[r.product ? `für ${r.product}` : '', r.used ? `${r.used}× gebrüht` : '', r.rating ? `★ ${num(Math.round(r.rating * 10) / 10)}` : ''].filter(Boolean).join(', ') || (r.by ? `von ${r.by}` : null);
</script>

<Header title="Rezepte"><Btn variant="secondary" href="/rezepte/neu"><Plus size={20} strokeWidth={3} /> Neu</Btn></Header>
<div class="scroller mb-5 gap-2! pb-0.5!">
	<button type="button" class="chip" aria-pressed={!method} onclick={() => (method = '')}>Alle</button>
	{#each present as m (m.id)}<button type="button" class="chip" aria-pressed={method === m.id} onclick={() => (method = m.id)}>{m.name}</button>{/each}
</div>
<div class="grid gap-8">
	<section>
		<h2 class="mb-3">Eigene</h2>
		{#if own.length}<div class="panel rows overflow-hidden">{#each own as r (r.id)}<RecipeRow recipe={r} href="/rezepte/{r.id}" sub={sub(r)} />{/each}</div>
		{:else}<p class="text-muted-foreground">{method ? `Noch keins für ${METHODS[method].name}.` : 'Noch keins.'} Öffne eine gute Brühung und speichere sie als Rezept, oder übernimm einen Klassiker.</p>{/if}
	</section>
	{#if classics.length}
		<section><h2 class="mb-3">Klassiker</h2><div class="panel rows overflow-hidden">{#each classics as c (c.slug)}<RecipeRow recipe={c} href="/rezepte/klassiker/{c.slug}" sub={c.by === 'Standard' ? 'Guter Startpunkt' : `von ${c.by}`} />{/each}</div></section>
	{/if}
</div>
