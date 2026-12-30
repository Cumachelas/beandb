<script lang="ts">
	import { goto } from '$app/navigation';
	import { balanceText, strengthText, TASTE } from '#lib/advice.ts';
	import Btn from '#lib/components/Btn.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import { beanAge, date, shortDate } from '#lib/format.ts';
	import { METHODS } from '#lib/methods.ts';
	import { detailRows, mainRows, type Row } from '#lib/values.ts';

	let { data } = $props();
	const a = $derived(data.a);
	const b = $derived(data.b);
	type Brew = typeof data.a;
	const option = (x: (typeof data.same)[number]) => [date(x.brewedAt), x.grind ? `Mahlgrad ${x.grind}` : '', x.rating ? `${x.rating}★` : ''].filter(Boolean).join(', ');

	const taste = (x: Brew): Row[] => [
		['Sterne', x.rating ? `${x.rating} von 5` : ''], ['Balance', x.uneven ? 'Sauer und bitter' : (balanceText(x.balance) ?? '')], ['Stärke', strengthText(x.strength) ?? ''],
		...TASTE.map((t): Row => [t.label, x.taste[t.key] ? `${x.taste[t.key]} von 5` : '']), ['Aromen', x.flavors.join(', ')]
	];
	const brewing = (x: Brew): Row[] => {
		const age = beanAge(x, x.brewedAt);
		return [...mainRows(x.method, x), ...detailRows(x.method, x, x.grinder, x.brewer), ['Bohnenalter', age == null ? '' : age === 1 ? '1 Tag' : `${age} Tage`], ['Aufgüsse', x.steps.length ? String(x.steps.length) : '']];
	};
	/** Zeilen beider Seiten zusammenführen, Leeres weglassen */
	function merge(left: Row[], right: Row[]) {
		const l = new Map(left);
		const r = new Map(right);
		return [...new Set([...l.keys(), ...r.keys()])].map((label) => ({ label, a: l.get(label) || '–', b: r.get(label) || '–' })).filter((x) => x.a !== '–' || x.b !== '–');
	}
	const sections = $derived(b ? [{ title: 'Geschmack', rows: merge(taste(a), taste(b)) }, { title: 'Brühen', rows: merge(brewing(a), brewing(b)) }].filter((s) => s.rows.length) : []);
	const count = $derived(sections.at(-1)?.rows.filter((r) => r.a !== r.b).length ?? 0);
</script>

<Header title="Vergleich" back="/bruehungen/{a.id}" sub="{METHODS[a.method].name}, {a.product}" />
{#if !b}
	<Empty title="Noch nichts zum Vergleichen" text="Sobald du mit derselben Methode ein zweites Mal gebrüht hast, siehst du hier beide nebeneinander."><Btn variant="default" href="/bruehen?produkt={a.productId}&methode={a.method}">Brühen</Btn></Empty>
{:else}
	<div class="grid gap-6">
		<div><label class="label" for="mit">Vergleichen mit</label>
			<select id="mit" class="field h-13 font-semibold" value={String(b.id)} onchange={(e) => void goto(`/bruehungen/vergleich?a=${a.id}&b=${e.currentTarget.value}`, { replace: true, reset: false })}>
				{#if data.same.length}<optgroup label={a.product}>{#each data.same as x (x.id)}<option value={String(x.id)}>{option(x)}</option>{/each}</optgroup>{/if}
				{#if data.others.length}<optgroup label="Andere Kaffees">{#each data.others as x (x.id)}<option value={String(x.id)}>{x.product}, {option(x)}</option>{/each}</optgroup>{/if}
				{#if ![...data.same, ...data.others].some((x) => x.id === b.id)}<option value={String(b.id)}>{b.product}, {date(b.brewedAt)}</option>{/if}
			</select></div>
		<div class="panel overflow-hidden">
			<table class="w-full table-fixed">
				<caption class="sr-only">Zwei Brühungen nebeneinander</caption>
				<thead><tr class="border-b-2 border-foreground text-left align-bottom">
					<th scope="col" class="w-[32%] p-3 max-[360px]:px-2"><span class="sr-only">Angabe</span></th>
					{#each [a, b] as x (x.id)}<th scope="col" class="p-3"><a href="/bruehungen/{x.id}" class="line-clamp-2 leading-tight font-extrabold underline decoration-2 underline-offset-4">{x.productId === (x === a ? b : a).productId ? shortDate(x.brewedAt) : x.product}</a></th>{/each}
				</tr></thead>
				{#each sections as s (s.title)}
					<tbody>
						<tr class="border-y-2 border-foreground bg-muted first:border-t-0"><th scope="colgroup" colspan="3" class="px-3 py-1.5 text-left font-extrabold">{s.title}</th></tr>
						{#each s.rows as r (r.label)}
							{const other = $derived(r.a !== r.b)}
							<tr class="border-t-2 border-border align-top"><th scope="row" class="px-3 py-2 text-left text-sm font-medium max-[360px]:px-2 break-words text-muted-foreground hyphens-auto">{r.label}</th>{#each [r.a, r.b] as v, i (i)}<td class="figures px-3 py-2 break-words {other ? 'font-black text-cherry' : 'font-semibold'}">{v}</td>{/each}</tr>
						{/each}
					</tbody>
				{/each}
			</table>
		</div>
		<p class="hint -mt-2">Rot heisst: unterschiedlich.{count > 2 ? ` Hier sind es ${count} Angaben auf einmal, da ist schwer zu sagen, was den Geschmack geändert hat.` : ''}</p>
		{#if b.mine}<Btn href="/bruehen?produkt={b.productId}&methode={b.method}&von={b.id}">Wie rechts brühen</Btn>{/if}
	</div>
{/if}
