<script lang="ts">
	import Btn from '#lib/components/Btn.svelte';
	import Columns from '#lib/components/Columns.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import HBars from '#lib/components/HBars.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import { francs, num } from '#lib/format.ts';
	import { METHODS, type MethodId } from '#lib/methods.ts';

	let { data } = $props();
	const s = $derived(data.stats);
	const ranges = [['30', '30 Tage'], ['90', '90 Tage'], ['365', '1 Jahr'], ['alle', 'Alles']];
	const one = (n: number | null) => (n == null ? '–' : num(Math.round(n * 10) / 10));
	const kilos = $derived(s.grams >= 1000 ? `${num(Math.round(s.grams / 10) / 100)} kg` : `${num(Math.round(s.grams))} g`);
	const brews = (n: number) => `${n} ${n === 1 ? 'Brühung' : 'Brühungen'}`;
	const tiles = $derived([
		['Bohnen verbraucht', kilos],
		['Sorten', String(s.products)],
		['Ø Bewertung', one(s.rating)],
		['Pro Brühung', s.perCup == null ? '–' : francs(s.perCup)],
		['Tage mit Kaffee', String(s.activeDays)],
		['Tage in Folge', String(data.streak)]
	]);
</script>

{#snippet taste()}
	<section>
		<h2 class="mb-3">Dein Geschmack</h2>
		{#if data.profile.ready}
			{const p = $derived(data.profile)}
			<div class="panel grid gap-5 p-4">
				{#if p.flavors.length}<div><p class="mb-2 font-semibold">Diese Aromen magst du überdurchschnittlich</p><ul class="flex flex-wrap gap-2">{#each p.flavors as f (f.name)}<li class="rounded-full border-2 border-foreground bg-secondary px-3 py-1 font-semibold text-secondary-foreground">{f.name}</li>{/each}</ul></div>{/if}
				{#each p.groups as g (g.label)}
					<div><h3 class="mb-1.5">{g.label}</h3><ul class="grid gap-1">{#each g.rows as t (t.name)}<li class="flex items-baseline justify-between gap-3"><span class="min-w-0 truncate font-semibold">{t.name}</span><span class="shrink-0 text-sm text-muted-foreground"><span class="figures text-base font-black text-foreground">★ {one(t.rating)}</span> aus {t.brews}</span></li>{/each}</ul></div>
				{/each}
				{#if !p.flavors.length && !p.groups.length}<p>Noch kein Muster. Dafür müssen sich die Kaffees stärker unterscheiden.</p>{/if}
				<p class="hint">Aus allen {p.rated} bewerteten Brühungen, dein Schnitt ist {one(p.avg)}. Gezeigt wird, was mindestens dreimal vorkam.</p>
			</div>
		{:else}<p class="text-muted-foreground">Ab 8 bewerteten Brühungen mit 3 verschiedenen Kaffees zeigt beandb, welche Röstungen, Länder und Aromen dir liegen. Bisher: {data.profile.rated} und {data.profile.coffees}.</p>{/if}
	</section>
{/snippet}

<Header title="Statistik" back="/mehr">{#if data.any}<Btn size="sm" href="/rueckblick">Jahr</Btn>{/if}</Header>
{#if !data.any}
	<Empty title="Noch keine Zahlen" text="Nach den ersten Brühungen siehst du hier, was du wie oft und wie gerne trinkst."><Btn variant="default" href="/bruehen">Brühen</Btn></Empty>
{:else}
	<nav class="mb-6 grid grid-cols-4 gap-2" aria-label="Zeitraum">{#each ranges as [id, label] (id)}<a href="/statistik?zeit={id}" class="chip px-1 text-sm whitespace-nowrap" aria-current={data.range === id ? 'page' : undefined} data-sveltekit-reset="false" data-sveltekit-replacestate>{label}</a>{/each}</nav>
	<div class="grid gap-9">
		<section>
			<p class="display figures text-8xl">{s.count}</p>
			<p class="mt-2 mb-5 text-lg font-bold">{s.count === 1 ? 'Brühung' : 'Brühungen'}</p>
			<dl class="grid grid-cols-2 gap-3 sm:grid-cols-3">
				{#each tiles as [label, value] (label)}<div class="panel flex flex-col p-3.5"><dt class="order-2 mt-0.5 text-sm text-muted-foreground">{label}</dt><dd class="text-2xl font-black" style="font-stretch: 108%">{value}</dd></div>{/each}
			</dl>
		</section>
		{@render taste()}
		{#if s.count}
			<section class="panel p-4"><h2 class="mb-6">Brühungen pro {s.time.unit}</h2>
				<Columns name="Brühungen pro {s.time.unit}" cols={s.time.rows.map((r) => ({ label: s.time.unit === 'Woche' ? `Woche ab ${r.label}` : r.label, value: r.count, text: brews(r.count) })).map((c, i) => ({ ...c, tick: s.time.rows[i]!.label }))} />
			</section>
			<section class="panel p-4"><h2 class="mb-4">Methoden</h2>
				<HBars rows={s.methods.map((m) => ({ key: m.method, label: METHODS[m.method].name, value: m.count, text: `${m.count}${m.rating ? `, ★ ${one(m.rating)}` : ''}`, color: `var(--m-${m.method})` }))}>
					{#snippet icon(key)}<MethodBadge method={key as MethodId} size={40} />{/snippet}
				</HBars>
			</section>
			{#if s.best.length}
				<section><h2 class="mb-3">Deine Lieblinge</h2><ol class="panel rows overflow-hidden">{#each s.best as p, i (p.id)}<li><a href="/produkte/{p.id}" class="flex items-center gap-4 p-3 active:bg-muted"><span class="display figures w-8 text-center text-3xl {i === 0 ? 'text-primary' : ''}">{i + 1}</span><span class="min-w-0 flex-1"><span class="block truncate font-extrabold">{p.name}</span><span class="block truncate text-sm text-muted-foreground">{p.roaster}, {brews(p.count)}</span></span><span class="figures text-lg font-black"><span class="text-cherry">★</span> {one(p.rating)}</span></a></li>{/each}</ol></section>
			{/if}
			{#if s.countries.length}<section class="panel p-4"><h2 class="mb-4">Herkunft</h2><HBars rows={s.countries.map((c) => ({ key: c.name, label: c.name, value: c.count, text: String(c.count), color: 'var(--m-aeropress)' }))} /></section>{/if}
			{#if s.roasters.length > 1}<section class="panel p-4"><h2 class="mb-4">Hersteller</h2><HBars rows={s.roasters.map((c) => ({ key: c.name, label: c.name, value: c.count, text: String(c.count), color: 'var(--m-aeropress)' }))} /></section>{/if}
			{#if s.rating}<section class="panel p-4"><h2 class="mb-4">Noten</h2><HBars rows={[5, 4, 3, 2, 1].map((n) => ({ key: String(n), label: n === 1 ? '1 Stern' : `${n} Sterne`, value: s.ratings[n - 1]!, text: String(s.ratings[n - 1]), color: 'var(--m-aeropress)' }))} /></section>{/if}
			{#if s.perCup != null && s.pricedCount < s.count}<p class="hint">Der Preis pro Brühung zählt nur Brühungen aus Packungen mit Preis und Inhalt ({s.pricedCount} von {s.count}).</p>{/if}
		{:else}<p class="text-muted-foreground">In diesem Zeitraum hast du nichts gebrüht.</p>{/if}
	</div>
{/if}
