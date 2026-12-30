<!-- Verlauf beim Einstellen: was wurde geändert, wie hat es geschmeckt -->
<script lang="ts">
	import { balanceText, type Tip } from '#lib/advice.ts';
	import { num, shortDate, time } from '#lib/format.ts';
	import { METHODS, type MethodId } from '#lib/methods.ts';
	import type { BrewItem } from '#lib/server/repo.ts';
	import Stars from './Stars.svelte';
	import Tips from './Tips.svelte';

	let { brews, method, methods, onpick, tips }: { brews: BrewItem[]; method: MethodId; methods: MethodId[]; onpick: (m: MethodId) => void; tips: Tip[] } = $props();
	const byYield = $derived(METHODS[method].ratioBy === 'yield');
	const out = (b: BrewItem) => (byYield ? b.yield : (b.params.water as number | undefined));
	const rows = $derived(brews.slice(0, 8));
	const best = $derived(brews.filter((b) => b.rating).toSorted((a, b) => b.rating! - a.rating! || b.brewedAt - a.brewedAt)[0]);
	/** Fett, was sich gegenüber der Brühung davor geändert hat */
	const changed = (i: number, get: (b: BrewItem) => unknown) => rows[i + 1] !== undefined && get(rows[i]!) !== get(rows[i + 1]!);
</script>

<div class="grid gap-4">
	{#if methods.length > 1}
		<div class="scroller gap-2! pb-0!">{#each methods as m (m)}<button type="button" class="chip" aria-pressed={m === method} onclick={() => onpick(m)}>{METHODS[m].name}</button>{/each}</div>
	{/if}
	<Tips {tips} title="Beim nächsten {METHODS[method].name}" />
	{#if best && brews.length > 1}
		<a href="/bruehungen/{best.id}" class="panel flex items-center justify-between gap-3 p-4">
			<span><span class="text-sm font-semibold text-muted-foreground">Dein Bester bisher</span><span class="figures block text-lg font-extrabold">{[best.dose && `${num(best.dose)} g`, out(best) && `${num(out(best)!)} g`, best.grind && `Mahlgrad ${best.grind}`, time(best.time)].filter(Boolean).join(', ')}</span></span>
			<Stars value={best.rating!} size={16} />
		</a>
	{/if}
	{#if brews.length > 1}
		<div class="panel overflow-x-auto">
			<table class="figures w-full text-left whitespace-nowrap">
				<caption class="sr-only">Die letzten Brühungen im Vergleich</caption>
				<thead><tr class="border-b-2 border-foreground text-sm">{#each ['Wann', 'Mahl', 'In', byYield ? 'Yield' : 'Wasser', 'Zeit', 'Geschmack'] as h (h)}<th scope="col" class="px-2.5 py-2 font-bold first:pl-3.5">{h}</th>{/each}</tr></thead>
				<tbody>
					{#each rows as b, i (b.id)}
						<tr class="border-t-2 border-border first:border-t-0">
							<td class="py-2.5 pr-2.5 pl-3.5"><a href="/bruehungen/{b.id}" class="font-semibold underline decoration-2 underline-offset-4">{shortDate(b.brewedAt)}</a></td>
							<td class="px-2.5 {changed(i, (x) => x.grind) ? 'font-black text-cherry' : ''}">{b.grind ?? '–'}</td>
							<td class="px-2.5 {changed(i, (x) => x.dose) ? 'font-black text-cherry' : ''}">{num(b.dose) || '–'}</td>
							<td class="px-2.5 {changed(i, out) ? 'font-black text-cherry' : ''}">{num(out(b)) || '–'}</td>
							<td class="px-2.5">{time(b.time) || '–'}</td>
							<td class="px-2.5">{[b.uneven ? 'beides' : balanceText(b.balance)?.toLowerCase(), b.rating ? `${b.rating}★` : ''].filter(Boolean).join(' ') || '–'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="hint -mt-1">Rot heisst: anders als bei der Brühung davor.</p>
	{/if}
</div>
