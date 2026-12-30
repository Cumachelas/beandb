<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Btn from '#lib/components/Btn.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { ROAST_FOR } from '#lib/coffee.ts';

	let { data } = $props();
	const param = (key: string) => page.url.searchParams.get(key) ?? '';
	let q = $state('');
	let show = $state(param('zeig') || 'alle');
	let roast = $state(param('fuer'));
	let sort = $state(param('sort') || 'neu');

	const views = [
		{ id: 'alle', name: 'Alle', test: () => true },
		{ id: 'offen', name: 'Offen', test: (p: (typeof data.products)[number]) => !!p.bag?.openedAt },
		{ id: 'zu', name: 'Noch zu', test: (p: (typeof data.products)[number]) => !!p.bag && !p.bag.openedAt },
		{ id: 'favorit', name: 'Favoriten', test: (p: (typeof data.products)[number]) => p.favorite },
		{ id: 'wunsch', name: 'Wunschliste', test: (p: (typeof data.products)[number]) => p.wish }
	];
	const sorts = {
		neu: { name: 'Neueste zuerst', by: (a: (typeof data.products)[number], b: (typeof data.products)[number]) => b.createdAt - a.createdAt },
		zuletzt: { name: 'Zuletzt gebrüht', by: (a: (typeof data.products)[number], b: (typeof data.products)[number]) => (b.lastBrewed ?? 0) - (a.lastBrewed ?? 0) },
		beste: { name: 'Beste Bewertung', by: (a: (typeof data.products)[number], b: (typeof data.products)[number]) => (b.rating ?? 0) - (a.rating ?? 0) || b.brews - a.brews },
		name: { name: 'Name', by: (a: (typeof data.products)[number], b: (typeof data.products)[number]) => a.name.localeCompare(b.name, 'de') }
	};
	const words = $derived(q.toLowerCase().split(/\s+/).filter(Boolean));
	const hay = (p: (typeof data.products)[number]) =>
		[p.name, p.roaster, ...p.flavors, ...p.origins.flatMap((o) => [o.country, o.region, o.farm, o.process, ...(o.varieties ?? [])])].join(' ').toLowerCase();
	const list = $derived(data.products
		.filter((views.find((v) => v.id === show) ?? views[0]!).test)
		// Omni passt zu beidem
		.filter((p) => !roast || p.roastFor === roast || (roast !== 'omni' && p.roastFor === 'omni'))
		.filter((p) => { const h = words.length ? hay(p) : ''; return words.every((w) => h.includes(w)); })
		.toSorted((sorts[sort as keyof typeof sorts] ?? sorts.neu).by));

	/** Filter in der Adresse halten, damit „Zurück“ sie wiederfindet */
	function remember(key: string, value: string, standard: string) {
		const url = new URL(page.url.href);
		if (value === standard) url.searchParams.delete(key);
		else url.searchParams.set(key, value);
		void goto(url, { shallow: true, replace: true });
	}
</script>

<Header title="Kaffees" sub={data.products.length ? `${data.products.length} ${data.products.length === 1 ? 'Sorte' : 'Sorten'}` : undefined}>
	<Btn variant="secondary" href="/produkte/neu"><Plus size={20} strokeWidth={3} /> Neu</Btn>
</Header>

{#if data.products.length}
	<div class="mb-5 grid gap-3">
		<input type="search" class="field" aria-label="Kaffees durchsuchen" placeholder="Name, Land, Aroma …" bind:value={q} />
		<div class="scroller gap-2! pb-0.5!">
			{#each views as v (v.id)}<button type="button" class="chip" aria-pressed={show === v.id} onclick={() => { show = v.id; remember('zeig', v.id, 'alle'); }}>{v.name}</button>{/each}
		</div>
		<div class="grid grid-cols-2 gap-2">
			<select class="field font-semibold" aria-label="Geröstet für" value={roast} onchange={(e) => { roast = e.currentTarget.value; remember('fuer', roast, ''); }}>
				<option value="">Jede Röstung</option>
				{#each ROAST_FOR as r (r.id)}<option value={r.id}>{r.id === 'omni' ? 'Nur Omni' : `Für ${r.name}`}</option>{/each}
			</select>
			<select class="field font-semibold" aria-label="Sortieren" value={sort} onchange={(e) => { sort = e.currentTarget.value; remember('sort', sort, 'neu'); }}>
				{#each Object.entries(sorts) as [id, s] (id)}<option value={id}>{s.name}</option>{/each}
			</select>
		</div>
	</div>
	{#if list.length}
		<ul class="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">{#each list as p (p.id)}<li><ProductCard product={p} /></li>{/each}</ul>
	{:else}
		<Empty title="Nichts gefunden" text="Kein Kaffee passt zu dieser Auswahl."><Btn size="sm" onclick={() => { q = ''; show = 'alle'; roast = ''; void goto('/produkte', { shallow: true, replace: true }); }}>Auswahl zurücksetzen</Btn></Empty>
	{/if}
{:else}
	<Empty title="Noch kein Kaffee" text="Fotografiere die Packung und tippe Name und Hersteller ein. Das reicht für den Anfang."><Btn variant="default" href="/produkte/neu">Kaffee erfassen</Btn></Empty>
{/if}
