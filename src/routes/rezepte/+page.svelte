<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Btn from '#lib/components/Btn.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';
	import { num } from '#lib/format.ts';
	import { METHOD_LIST, METHODS, type MethodId } from '#lib/methods.ts';
	import { credit } from '#lib/values.ts';

	let { data } = $props();
	type Recipe = (typeof data.recipes)[number];
	let q = $state('');
	let method = $state<MethodId | ''>('');
	const present = $derived(METHOD_LIST.filter((m) => data.recipes.some((r) => r.method === m.id)));
	const words = $derived(q.toLowerCase().split(/\s+/).filter(Boolean));
	const hay = (r: Recipe) => [r.name, r.product, credit(r.source).by, r.by, METHODS[r.method].name].join(' ').toLowerCase();
	const list = $derived(data.recipes.filter((r) => (!method || r.method === method) && words.every((w) => hay(r).includes(w))));
	const sub = (r: Recipe) => {
		const by = credit(r.source).by || r.by;
		return [r.product ? `für ${r.product}` : '', by ? `von ${by}` : '', r.used ? `${r.used}× gebrüht` : '', r.rating ? `★ ${num(Math.round(r.rating * 10) / 10)}` : ''].filter(Boolean).join(', ') || null;
	};
</script>

<Header title="Rezepte"><Btn variant="secondary" href="/rezepte/neu"><Plus size={20} strokeWidth={3} /> Neu</Btn></Header>
{#if data.recipes.length}
	<div class="mb-5 grid gap-3">
		<input type="search" class="field" aria-label="Rezepte durchsuchen" placeholder="Name, Kaffee, Person …" bind:value={q} />
		{#if present.length > 1}
			<div class="scroller gap-2! pb-0.5!">
				<button type="button" class="chip" aria-pressed={!method} onclick={() => (method = '')}>Alle</button>
				{#each present as m (m.id)}<button type="button" class="chip" aria-pressed={method === m.id} onclick={() => (method = m.id)}>{m.name}</button>{/each}
			</div>
		{/if}
	</div>
	{#if list.length}<div class="panel rows overflow-hidden">{#each list as r (r.id)}<RecipeRow recipe={r} href="/rezepte/{r.id}" sub={sub(r)} />{/each}</div>
	{:else}<Empty title="Nichts gefunden" text="Kein Rezept passt zu dieser Auswahl."><Btn size="sm" onclick={() => { q = ''; method = ''; }}>Auswahl zurücksetzen</Btn></Empty>{/if}
{:else}
	<Empty title="Noch kein Rezept" text="Öffne eine gute Brühung und speichere sie als Rezept, oder leg eines von Hand an."><Btn variant="default" href="/rezepte/neu">Rezept anlegen</Btn></Empty>
{/if}
