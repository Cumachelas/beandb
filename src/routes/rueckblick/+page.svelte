<script lang="ts">
	import Btn from '#lib/components/Btn.svelte';
	import Columns from '#lib/components/Columns.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodIcon from '#lib/components/MethodIcon.svelte';
	import { francs, num } from '#lib/format.ts';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const r = $derived(data.recap);
	const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
	const month = (i: number, style: 'short' | 'long') => new Date(2026, i, 1).toLocaleDateString('de-CH', { month: style });
	const brews = (n: number) => `${n} ${n === 1 ? 'Brühung' : 'Brühungen'}`;
</script>

<Header title={r ? `Dein ${r.year}` : 'Rückblick'} back="/statistik" />
{#if !r}
	<Empty title="Noch kein Jahr" text="Nach den ersten Brühungen fasst beandb hier dein Kaffeejahr zusammen."><Btn variant="default" href="/bruehen">Brühen</Btn></Empty>
{:else}
	{#if data.years.length > 1}<nav class="mb-6 flex flex-wrap gap-2" aria-label="Jahr">{#each data.years as y (y)}<a href="/rueckblick?jahr={y}" class="chip" aria-current={y === r.year ? 'page' : undefined} data-sveltekit-replacestate>{y}</a>{/each}</nav>{/if}
	<div class="grid gap-4">
		<section class="rounded-brutalist border-2 border-foreground bg-primary p-5 text-primary-foreground shadow-brutalist">
			<p class="display figures text-8xl">{r.count}</p>
			<p class="mt-2 text-xl font-extrabold">Mal Kaffee gebrüht, an {r.activeDays} {r.activeDays === 1 ? 'Tag' : 'Tagen'}</p>
		</section>
		<a href="/produkte/{r.product.productId}" class="lift block rounded-brutalist border-2 border-foreground bg-secondary p-5 text-secondary-foreground">
			<span class="font-bold">Am häufigsten in der Tasse</span><span class="display block py-1 text-4xl break-words">{r.product.product}</span><span class="font-semibold">{r.product.roaster}, {brews(r.product.count)}</span>
		</a>
		<div class="grid grid-cols-2 gap-4">
			<section class="flex flex-col justify-between rounded-brutalist border-2 border-foreground p-4 text-ink" style="background: var(--m-{r.method.method})"><MethodIcon method={r.method.method} size={44} /><p class="mt-4"><span class="display block text-2xl">{METHODS[r.method.method].name}</span><span class="font-semibold">{brews(r.method.count)}</span></p></section>
			<section class="panel flex flex-col justify-between p-4"><p class="display figures text-4xl">{r.grams >= 1000 ? num(Math.round(r.grams / 100) / 10) : num(Math.round(r.grams))}<span class="ml-1 text-xl">{r.grams >= 1000 ? 'kg' : 'g'}</span></p><p class="mt-4 font-semibold">Bohnen gemahlen</p></section>
			<section class="panel p-4"><p class="display figures text-4xl">{r.products}</p><p class="mt-1 font-semibold">{r.products === 1 ? 'Kaffee' : 'Kaffees'}, davon {r.discovered} neu</p></section>
			<section class="panel p-4"><p class="display figures text-4xl">{r.longest}</p><p class="mt-1 font-semibold">{r.longest === 1 ? 'Tag' : 'Tage'} in Folge, deine längste Serie</p></section>
		</div>
		{#if r.best}<a href="/produkte/{r.best.id}" class="panel lift block p-5"><span class="font-bold text-muted-foreground">Hat dir am besten geschmeckt</span><span class="display block py-1 text-3xl break-words">{r.best.name}</span><span class="font-semibold"><span class="text-cherry">★</span> {num(Math.round(r.best.rating * 10) / 10)} im Schnitt, {r.best.roaster}</span></a>{/if}
		<section class="panel p-4"><h2 class="mb-6">Monat für Monat</h2><Columns name="Brühungen pro Monat" cols={r.months.map((n, i) => ({ label: month(i, 'long'), tick: month(i, 'short').slice(0, 1).toUpperCase(), value: n, text: brews(n) }))} /></section>
		<section class="panel p-4"><p class="text-lg leading-snug">Dein Kaffeetag ist der <strong>{DAYS[r.weekday]}</strong>, am liebsten um <strong>{r.hour} Uhr</strong>. Am meisten kam von <strong>{r.roaster.name}</strong>{r.country ? `, am häufigsten aus ` : ''}{#if r.country}<strong>{r.country.name}</strong>{/if}.</p>
			{#if r.spent != null}<p class="mt-2">Bohnen für <strong>{francs(r.spent)}</strong>{r.pricedCount < r.count ? `, gezählt bei ${r.pricedCount} von ${r.count} Brühungen mit Preis` : ''}.</p>{/if}</section>
	</div>
{/if}
