<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Btn from '#lib/components/Btn.svelte';
	import CupArt from '#lib/components/CupArt.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';

	let { data } = $props();
	let q = $state('');
	const words = $derived(q.toLowerCase().split(/\s+/).filter(Boolean));
	const list = $derived(data.cups.filter((c) => { const h = `${c.name} ${c.origin ?? ''}`.toLowerCase(); return words.every((w) => h.includes(w)); }));
</script>

<Header title="Tassen"><Btn variant="secondary" href="/tassen/neu"><Plus size={20} strokeWidth={3} /> Neu</Btn></Header>
{#if data.cups.length}
	<input type="search" class="field mb-5" aria-label="Tassen durchsuchen" placeholder="Name oder Herkunft …" bind:value={q} />
	{#if list.length}
		<ul class="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
			{#each list as c (c.id)}
				<li><a href="/tassen/{c.id}" class="panel lift flex h-full flex-col overflow-hidden">
					<CupArt photo={c.photo} id={c.id} class="aspect-square w-full border-b-2 border-foreground" />
					<span class="grid gap-0.5 p-3"><span class="leading-tight font-extrabold [overflow-wrap:anywhere]">{c.name}</span>{#if c.origin}<span class="line-clamp-2 text-sm text-muted-foreground">{c.origin}</span>{/if}<span class="figures text-sm font-semibold">{c.used === 1 ? '1 Brühung' : `${c.used} Brühungen`}</span></span>
				</a></li>
			{/each}
		</ul>
	{:else}<Empty title="Nichts gefunden" text="Keine Tasse passt zu „{q}“."><Btn size="sm" onclick={() => (q = '')}>Suche leeren</Btn></Empty>{/if}
{:else}<Empty title="Noch keine Tassen" text="Erfasse deine Lieblingstassen mit Bild und Herkunft. Beim Brühen tippst du dann an, aus welcher du trinkst."><Btn variant="default" href="/tassen/neu">Tasse erfassen</Btn></Empty>{/if}
