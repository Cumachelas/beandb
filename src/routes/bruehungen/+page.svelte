<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import X from '@lucide/svelte/icons/x';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import BrewRow from '#lib/components/BrewRow.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import { day } from '#lib/format.ts';
	import { METHOD_LIST } from '#lib/methods.ts';

	let { data } = $props();
	const filtered = $derived(!!(data.filter.q || data.filter.method || data.filter.rating || data.product || data.filter.mine));
	const groups = $derived.by(() => {
		const out: { label: string; list: typeof data.brews }[] = [];
		for (const b of data.brews) {
			const label = day(b.brewedAt);
			if (out.at(-1)?.label !== label) out.push({ label, list: [] });
			out.at(-1)!.list.push(b);
		}
		return out;
	});
	function set(key: string, value: string) {
		const url = new URL(page.url.href);
		if (value) url.searchParams.set(key, value);
		else url.searchParams.delete(key);
		if (key !== 'seiten') url.searchParams.delete('seiten');
		void goto(url, { replace: true, reset: false });
	}
	let wait: ReturnType<typeof setTimeout>;
</script>

<Header title="Brühungen"><Btn variant="secondary" href="/bruehen"><Plus size={20} strokeWidth={3} /> Neu</Btn></Header>
{#if data.brews.length || filtered}
	<div class="mb-6 grid gap-2">
		{#if data.others}<div class="grid grid-cols-2 gap-2" role="group" aria-label="Wessen Brühungen"><button type="button" class="chip" aria-pressed={!data.filter.mine} onclick={() => set('wer', '')}>Von allen</button><button type="button" class="chip" aria-pressed={data.filter.mine} onclick={() => set('wer', 'meine')}>Nur meine</button></div>{/if}
		<input type="search" class="field" aria-label="Brühungen durchsuchen" placeholder="Kaffee, Hersteller, Aroma, Notiz …" value={data.filter.q} oninput={(e) => { const v = e.currentTarget.value; clearTimeout(wait); wait = setTimeout(() => set('q', v.trim()), 250); }} />
		<div class="grid grid-cols-2 gap-2">
			<select class="field font-semibold" aria-label="Methode" value={data.filter.method} onchange={(e) => set('methode', e.currentTarget.value)}><option value="">Alle Methoden</option>{#each METHOD_LIST as m (m.id)}<option value={m.id}>{m.name}</option>{/each}</select>
			<select class="field font-semibold" aria-label="Bewertung" value={String(data.filter.rating)} onchange={(e) => set('sterne', e.currentTarget.value === '0' ? '' : e.currentTarget.value)}><option value="0">Jede Note</option>{#each [3, 4, 5] as n (n)}<option value={String(n)}>{n === 5 ? '5 Sterne' : `Ab ${n} Sternen`}</option>{/each}</select>
		</div>
		{#if data.product}<button type="button" class="chip justify-self-start bg-secondary! text-ink" onclick={() => set('produkt', '')}>{data.product} <X size={16} strokeWidth={3} aria-label="Filter entfernen" /></button>{/if}
	</div>
{/if}
{#if groups.length}
	<div class="grid gap-6">
		{#each groups as g (g.label)}<section><h2 class="mb-2 text-base!">{g.label}</h2><div class="panel rows overflow-hidden">{#each g.list as b (b.id)}<BrewRow brew={b} showProduct showTime showBy={b.userId !== data.userId} />{/each}</div></section>{/each}
		{#if data.more}<Btn onclick={() => set('seiten', String(data.pages + 1))}>Ältere laden</Btn>{/if}
	</div>
{:else if filtered}
	<Empty title="Nichts gefunden" text="Keine Brühung passt zu dieser Auswahl."><Btn size="sm" href="/bruehungen">Auswahl zurücksetzen</Btn></Empty>
{:else}
	<Empty title="Noch nichts gebrüht" text="Starte den Timer, dann füllt sich die Liste von selbst."><Btn variant="default" href="/bruehen">Brühen</Btn></Empty>
{/if}
