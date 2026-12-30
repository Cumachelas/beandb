<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import Flame from '@lucide/svelte/icons/flame';
	import Package from '@lucide/svelte/icons/package';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Search from '@lucide/svelte/icons/search';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import BrewRow from '#lib/components/BrewRow.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import CoffeeArt from '#lib/components/CoffeeArt.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import Person from '#lib/components/Person.svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { num, ratioText, time } from '#lib/format.ts';
	import { METHODS, ratio } from '#lib/methods.ts';

	let { data } = $props();
	const user = $derived(data.user!);
	const hour = new Date().getHours();
	const hello = hour < 5 ? 'Noch wach' : hour < 11 ? 'Guten Morgen' : hour < 14 ? 'Mahlzeit' : hour < 18 ? 'Guten Nachmittag' : 'Guten Abend';
	const last = $derived(data.last);
	const out = $derived(last && (METHODS[last.method].ratioBy === 'yield' ? last.yield : (last.params.water as number | undefined)));
	const weekCount = $derived(data.week.reduce((n, d) => n + d.count, 0));
	const weekMax = $derived(Math.max(1, ...data.week.map((d) => d.count)));

	const steps = $derived([
		{ done: data.setup.product != null, title: 'Ersten Kaffee erfassen', text: 'Foto, Name, Hersteller. Der Rest hat Zeit.', href: '/produkte/neu' },
		{ done: data.setup.gear, title: 'Mühle eintragen', text: 'Dann merkt sich beandb den Mahlgrad pro Kaffee.', href: '/geraete' },
		{ done: data.setup.recipe, title: 'Rezept übernehmen', text: 'Bekannte Rezepte liegen schon bereit.', href: '/rezepte' },
		{ done: data.total > 0, title: 'Erste Brühung', text: 'Timer starten, Werte antippen, bewerten.', href: data.setup.product ? `/bruehen?produkt=${data.setup.product}` : '/bruehen' }
	]);
</script>

<header class="mb-6 flex items-center gap-3">
	<div class="min-w-0 flex-1">
		<p class="font-semibold text-muted-foreground">{hello},</p>
		<h1 class="display truncate pb-1 text-[2.125rem] capitalize">{user.name}</h1>
	</div>
	<a href="/suche" aria-label="Suchen" class="panel grid size-12 place-items-center rounded-full!"><Search size={21} strokeWidth={2.75} /></a>
	<a href="/konto" aria-label="Dein Konto"><Person name={user.name} color={user.color} size={48} /></a>
</header>

<div class="grid gap-9">
	{#if last}
		<section class="grid gap-3">
			<a href="/bruehen?produkt={last.productId}&methode={last.method}" class="panel lift block overflow-hidden bg-primary! text-primary-foreground">
				<span class="flex items-stretch border-b-2 border-foreground">
					<CoffeeArt photo={last.photo} id={last.productId} roaster={last.roaster} name={last.product} class="size-28 shrink-0 border-r-2 border-foreground" />
					<span class="flex min-w-0 flex-1 flex-col justify-center px-4 py-3">
						<span class="font-bold">Nochmal {METHODS[last.method].name}</span>
						<span class="display line-clamp-2 py-0.5 text-[1.625rem]">{last.product}</span>
						<span class="truncate font-medium">{last.roaster}</span>
					</span>
				</span>
				<span class="grid grid-cols-4 divide-x-2 divide-foreground bg-card text-card-foreground">
					{#each [['Kaffee', last.dose == null ? '–' : `${num(last.dose)} g`], [METHODS[last.method].ratioBy === 'yield' ? 'Yield' : 'Wasser', out ? `${num(out)} g` : '–'], ['Mahlgrad', last.grind ?? '–'], ['Zeit', time(last.time) || '–']] as [label, value] (label)}
						<span class="flex min-w-0 flex-col px-2 py-2.5 text-center"><span class="figures truncate text-lg font-extrabold">{value}</span><span class="text-[0.8125rem] text-muted-foreground">{label}</span></span>
					{/each}
				</span>
				<span class="flex items-center justify-between gap-3 border-t-2 border-foreground px-4 py-3">
					<span class="font-semibold">{#if last.tip}Tipp: {last.tip.title}{:else}{ratioText(ratio(last.method, last)) || 'Los gehts'}{/if}</span>
					<ArrowRight size={24} strokeWidth={3} class="shrink-0" />
				</span>
			</a>
			{#if data.again.length}
				<div class="scroller">
					{#each data.again as b (b.id)}
						<a href="/bruehen?produkt={b.productId}&methode={b.method}" class="panel flex max-w-64 items-center gap-2.5 p-2 pr-4"><MethodBadge method={b.method} size={40} /><span class="min-w-0"><span class="block truncate leading-tight font-extrabold">{b.product}</span><span class="text-sm text-muted-foreground">{METHODS[b.method].name}</span></span></a>
					{/each}
				</div>
			{/if}
		</section>
	{:else}
		<section class="grid gap-4">
			<h2 class="text-2xl!">In vier Schritten startklar</h2>
			<ol class="panel rows">
				{#each steps as s, i (s.title)}
					<li><a href={s.href} class="flex items-center gap-3 p-4 {s.done ? 'text-muted-foreground' : ''}">
						<span class="grid size-10 shrink-0 place-items-center rounded-full border-2 border-foreground font-black {s.done ? 'bg-success text-ink' : 'bg-secondary text-ink'}">{#if s.done}<Check size={20} strokeWidth={3.5} />{:else}{i + 1}{/if}</span>
						<span class="flex-1"><span class="block font-extrabold {s.done ? 'line-through' : ''}">{s.title}</span>{#if !s.done}<span class="text-sm text-muted-foreground">{s.text}</span>{/if}</span>
						{#if !s.done}<ArrowRight size={20} strokeWidth={3} />{/if}
					</a></li>
				{/each}
			</ol>
		</section>
	{/if}

	{#if data.due.length || data.low.length}
		<section class="panel rows overflow-hidden" aria-label="Zu tun">
			{#each data.low as p (p.id)}
				<div class="flex min-h-16 items-center gap-3 px-4 py-2"><Package size={22} strokeWidth={2.5} class="shrink-0" /><a href="/produkte/{p.id}" class="min-w-0 flex-1"><span class="block truncate font-extrabold">{p.name}</span><span class="text-sm text-muted-foreground">{p.left ? `Nur noch ${p.left} g` : 'Rechnerisch leer'}</span></a>{#if p.url}<Btn size="sm" href={p.url} target="_blank" rel="noreferrer">Zum Shop</Btn>{/if}</div>
			{/each}
			{#each data.due as c (c.id)}
				<div class="flex min-h-16 items-center gap-3 px-4 py-2"><Sparkles size={22} strokeWidth={2.5} class="shrink-0" /><a href="/pflege" class="min-w-0 flex-1"><span class="block font-extrabold">{c.name}</span><span class="text-sm text-muted-foreground">{c.gear}, {c.label.charAt(0).toLowerCase() + c.label.slice(1)}</span></a>
					<ActionForm action="?/erledigt" class="" done="Erledigt"><input type="hidden" name="id" value={c.id} /><Btn type="submit" size="sm" aria-label="{c.name} erledigt">Erledigt</Btn></ActionForm></div>
			{/each}
		</section>
	{/if}

	{#if data.open.length}
		<section>
			<div class="mb-3 flex items-baseline justify-between"><h2>Offene Packungen</h2><a href="/produkte?zeig=offen" class="font-semibold text-leaf underline decoration-2 underline-offset-4">Alle</a></div>
			<div class="scroller">{#each data.open.slice(0, 10) as p (p.id)}<div class="w-44"><ProductCard product={p} showBag /></div>{/each}</div>
		</section>
	{/if}

	{#if data.total}
		<section>
			<h2 class="mb-3">Letzte sieben Tage</h2>
			<a href="/statistik" class="panel lift grid grid-cols-[auto_1fr] items-end gap-5 p-4">
				<span>
					<span class="display figures block text-6xl">{weekCount}</span>
					<span class="mt-2 block font-semibold">{weekCount === 1 ? 'Brühung' : 'Brühungen'}</span>
					{#if data.streak > 1}<span class="mt-1 flex items-center gap-1 text-sm font-bold text-cherry"><Flame size={16} strokeWidth={2.75} /> {data.streak} Tage in Folge</span>{/if}
				</span>
				<span class="grid h-24 grid-cols-7 items-end gap-1.5" role="img" aria-label={data.week.map((d) => `${d.label}: ${d.count}`).join(', ')}>
					{#each data.week as d, i (i)}
						<span class="flex h-full flex-col items-center justify-end gap-1">
							<span class="w-full rounded-t-[4px] {d.count ? '' : 'bg-border'}" style="height: {d.count ? Math.max(10, (d.count / weekMax) * 66) : 4}px; {d.count ? 'background: var(--m-aeropress)' : ''}"></span>
							<span class="text-xs {d.today ? 'font-black' : 'text-muted-foreground'}">{d.label}</span>
						</span>
					{/each}
				</span>
			</a>
		</section>

		<section>
			<div class="mb-3 flex items-baseline justify-between"><h2>Zuletzt gebrüht</h2><a href="/bruehungen" class="font-semibold text-leaf underline decoration-2 underline-offset-4">Alle</a></div>
			<div class="panel rows overflow-hidden">{#each data.recent as b (b.id)}<BrewRow brew={b} showProduct />{/each}</div>
		</section>
	{/if}

	{#if data.wishes.length}
		<section><h2 class="mb-3">Will ich probieren</h2><div class="scroller">{#each data.wishes as p (p.id)}<div class="w-40"><ProductCard product={p} /></div>{/each}</div></section>
	{/if}

	{#if last && !data.open.length}
		<section class="panel grid justify-items-start gap-3 border-dashed p-4"><p>Trag beim Kaffee die Packung ein. Dann siehst du hier, was offen ist, wie frisch es ist und wie viel übrig bleibt.</p><Btn size="sm" href="/produkte/{last.productId}">Packung erfassen</Btn></section>
	{/if}
</div>
