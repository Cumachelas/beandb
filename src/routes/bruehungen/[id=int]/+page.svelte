<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import GitCompareArrows from '@lucide/svelte/icons/git-compare-arrows';
	import Lock from '@lucide/svelte/icons/lock';
	import Pencil from '@lucide/svelte/icons/pencil';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import Star from '@lucide/svelte/icons/star';
	import { enhance } from '$app/forms';
	import { RATING, TASTE, tasteLine } from '#lib/advice.ts';
	import Btn from '#lib/components/Btn.svelte';
	import CupArt from '#lib/components/CupArt.svelte';
	import CoffeeArt from '#lib/components/CoffeeArt.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import Fresh from '#lib/components/Fresh.svelte';
	import Gallery from '#lib/components/Gallery.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import ShareButton from '#lib/components/ShareButton.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import TasteChart from '#lib/components/TasteChart.svelte';
	import Tips from '#lib/components/Tips.svelte';
	import ValueList from '#lib/components/ValueList.svelte';
	import { beanAge, dateTime, francs, num, time } from '#lib/format.ts';
	import { drinkName } from '#lib/methods.ts';
	import { shareText } from '#lib/values.ts';

	let { data } = $props();
	const b = $derived(data.brew);
	const age = $derived(beanAge(b, b.brewedAt));
	const cost = $derived(b.bagPrice != null && b.bagWeight && b.dose ? (b.bagPrice / b.bagWeight) * b.dose : null);

	/** Was war anders als beim Mal davor? */
	const diff = $derived.by(() => {
		const p = data.before;
		if (!p) return [];
		const out: string[] = [];
		if (p.grind !== b.grind && p.grind && b.grind) out.push(`Mahlgrad ${p.grind} → ${b.grind}`);
		if (p.dose !== b.dose && p.dose && b.dose) out.push(`Kaffee ${num(p.dose)} → ${num(b.dose)} g`);
		const [w0, w1] = [p.params.water as number | undefined, b.params.water as number | undefined];
		if (w0 !== w1 && w0 && w1) out.push(`Wasser ${num(w0)} → ${num(w1)} g`);
		if (p.yield !== b.yield && p.yield && b.yield) out.push(`Yield ${num(p.yield)} → ${num(b.yield)} g`);
		const [t0, t1] = [p.params.temp as number | undefined, b.params.temp as number | undefined];
		if (t0 !== t1 && t0 && t1) out.push(`Temperatur ${num(t0)} → ${num(t1)} °C`);
		if (p.time !== b.time && p.time && b.time) out.push(`Zeit ${time(p.time)} → ${time(b.time)}`);
		return out;
	});
</script>

<Header title="{b.product} {drinkName(b.method, b.params)}" back="/bruehungen" sub="{dateTime(b.brewedAt)}{b.mine ? '' : `, von ${b.by}`}"><MethodBadge method={b.method} size={52} /></Header>

<div class="grid gap-7">
	{#if b.private}<p class="-mb-3 flex items-center gap-2 font-semibold text-muted-foreground"><Lock size={18} strokeWidth={2.75} /> Privat, nur für dich sichtbar</p>{/if}
	<a href="/produkte/{b.productId}" class="panel lift flex items-center gap-3 overflow-hidden">
		<CoffeeArt photo={data.product.photo} id={b.productId} roaster={b.roaster} name={b.product} class="size-20 shrink-0 border-r-2 border-foreground" />
		<span class="min-w-0 flex-1 py-2 pr-3"><span class="block truncate text-lg font-extrabold">{b.product}</span><span class="block truncate text-sm text-muted-foreground">{b.roaster}</span>
			{#if age != null}<span class="mt-1 flex flex-wrap items-center gap-2 text-sm"><span class="figures">{age === 1 ? '1 Tag' : `${age} Tage`} nach Röstung{b.frozenAt ? ', ohne Gefrierzeit' : ''}</span><Fresh bag={b} roastFor={data.product.roastFor} roast={data.product.roast} at={b.brewedAt} /></span>{/if}</span>
	</a>

	<section class="grid gap-3">
		{#if b.mine}
			<form method="POST" action="?/bewerten" class="-ml-2 flex text-cherry" aria-label="Bewertung" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
				{#each [1, 2, 3, 4, 5] as n (n)}<button name="sterne" value={b.rating === n ? 0 : n} aria-label="{n} von 5 Sternen" aria-pressed={b.rating === n} class="grid h-12 w-13 touch-manipulation place-items-center"><Star size={38} strokeWidth={2} fill={b.rating && n <= b.rating ? 'currentColor' : 'none'} /></button>{/each}
			</form>
		{:else if b.rating}<Stars value={b.rating} size={30} />{/if}
		{#if b.rating}<p class="-mt-2 text-lg font-bold">{RATING[b.rating - 1]}</p>{/if}
		{#if TASTE.some((t) => b.taste[t.key])}<TasteChart taste={b.taste} />{/if}
		{#if b.notes}<p class="whitespace-pre-line">{b.notes}</p>{/if}
		{#if b.flavors.length}<ul class="flex flex-wrap gap-2">{#each b.flavors as f (f)}<li class="rounded-full border-2 border-foreground bg-card px-3 py-1 font-semibold">{f}</li>{/each}</ul>{/if}
	</section>

	<ValueList method={b.method} values={b} grinder={b.grinder} brewer={b.brewer} />
	{#if cost != null}<p class="hint -mt-4">Bohnen für {francs(cost)}.</p>{/if}

	{#if data.before && diff.length}
		<section class="panel p-4"><h2 class="mb-2">Anders als davor</h2><ul class="figures grid gap-1 font-semibold">{#each diff as d (d)}<li>{d}</li>{/each}</ul>
			{#if data.before.rating && b.rating}<p class="mt-2 text-muted-foreground">{b.rating > data.before.rating ? 'Schmeckt dir besser' : b.rating < data.before.rating ? 'Schmeckt dir weniger' : 'Gleiche Note'}: {data.before.rating} → {b.rating} Sterne</p>{/if}
		</section>
	{/if}

	<Tips tips={data.tips} title="Beim nächsten Mal" />
	<Gallery ids={b.photoIds} alt="Foto der Brühung" />

	{#if b.cupId && b.cup}
		<a href="/tassen/{b.cupId}" class="panel lift flex items-center gap-3 overflow-hidden">
			<CupArt photo={b.cupPhoto} id={b.cupId} class="size-20 shrink-0 border-r-2 border-foreground" />
			<span class="min-w-0 flex-1 py-2 pr-3"><span class="block text-sm text-muted-foreground">Getrunken aus</span><span class="block truncate text-lg font-extrabold">{b.cup}</span>{#if b.cupOrigin}<span class="block truncate text-sm text-muted-foreground">{b.cupOrigin}</span>{/if}</span>
		</a>
	{/if}

	{#if b.recipeId && b.recipe}<Btn href="/rezepte/{b.recipeId}"><BookOpen size={18} strokeWidth={2.75} /> Rezept: {b.recipe}</Btn>{/if}

	{#if b.mine}
		<div class="grid gap-3 sm:grid-cols-2">
			<Btn variant="default" size="lg" href="/bruehen?produkt={b.productId}&methode={b.method}&von={b.id}"><RotateCw size={20} strokeWidth={3} /> Nochmal so</Btn>
			<Btn size="lg" href="/rezepte/neu?bruehung={b.id}"><BookOpen size={20} strokeWidth={2.75} /> Als Rezept speichern</Btn>
		</div>
		<div class="flex flex-wrap gap-3 border-t-2 border-border pt-6">
			<Btn href="/bruehungen/{b.id}/bearbeiten"><Pencil size={18} strokeWidth={2.75} /> Bearbeiten</Btn>
			<Btn href="/bruehungen/vergleich?a={b.id}"><GitCompareArrows size={18} strokeWidth={2.75} /> Vergleichen</Btn>
			<ShareButton title={b.product} text={shareText({ title: `${b.product}, ${b.roaster}`, method: b.method, values: b, grinder: b.grinder, brewer: b.brewer, notes: b.notes, verdict: [[b.rating ? `${b.rating} von 5 Sternen` : '', tasteLine(b.taste)].filter(Boolean).join('. ')] })} />
			<ConfirmButton variant="ghost" title="Brühung löschen?" text="Werte, Bewertung und Fotos sind danach weg.">Löschen</ConfirmButton>
		</div>
	{/if}
</div>
