<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Check from '@lucide/svelte/icons/check';
	import Coffee from '@lucide/svelte/icons/coffee';
	import CupSoda from '@lucide/svelte/icons/cup-soda';
	import History from '@lucide/svelte/icons/history';
	import Package from '@lucide/svelte/icons/package';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import Store from '@lucide/svelte/icons/store';
	import Wrench from '@lucide/svelte/icons/wrench';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import InstallCard from '#lib/components/InstallCard.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { num, time } from '#lib/format.ts';
	import { drinkName, METHODS } from '#lib/methods.ts';

	let { data } = $props();
	let adding = $state(false);

	const tile = 'lift shine flex min-h-28 flex-col justify-between rounded-brutalist border-2 border-foreground p-3.5 text-left text-ink';
	const kinds = [
		{ href: '/produkte/neu', label: 'Kaffee', text: 'Aus dem Shop-Link oder von Hand', icon: Coffee },
		{ href: '/hersteller/neu', label: 'Hersteller', text: 'Rösterei mit Ort und Website', icon: Store },
		{ href: '/rezepte/neu', label: 'Rezept', text: 'Eigene Werte und Aufgüsse', icon: BookOpen },
		{ href: '/geraete?neu=muehle', label: 'Mühle', text: 'Mit Skala und Schrittweite', icon: Wrench },
		{ href: '/geraete?neu=geraet', label: 'Gerät', text: 'Maschine, Dripper oder Kanne', icon: Wrench },
		{ href: '/tassen/neu', label: 'Tasse', text: 'Mit Bild und Herkunft', icon: CupSoda }
	];
	const facts = (b: (typeof data.again)[number]) => {
		const out = METHODS[b.method].ratioBy === 'yield' ? b.yield : (b.params.water as number | undefined);
		return [b.dose && out ? `${num(b.dose)} : ${num(out)} g` : '', b.grind && `Mahlgrad ${b.grind}`, time(b.time)].filter(Boolean).join(', ');
	};
	const steps = $derived([
		{ done: data.setup.product != null, title: 'Ersten Kaffee erfassen', text: 'Link zum Shop einfügen, der Rest füllt sich.', href: '/produkte/neu' },
		{ done: data.setup.gear, title: 'Mühle eintragen', text: 'Dann bleibt dir pro Kaffee der Mahlgrad gemerkt.', href: '/geraete?neu=muehle' },
		{ done: false, title: 'Erste Brühung', text: 'Timer starten, Werte antippen, bewerten.', href: data.setup.product ? `/bruehen?produkt=${data.setup.product}` : '/bruehen' }
	]);
</script>

<svelte:head><title>Start</title></svelte:head>
<h1 class="sr-only">Start</h1>

<div class="grid gap-8">
	<nav class="grid grid-cols-2 gap-3" aria-label="Schnellzugriff">
		<a href="/bruehen" class={tile} style="background: #ff6347"><Plus size={32} strokeWidth={3} /><span class="comic text-lg">Brühen</span></a>
		<button type="button" class={tile} style="background: #ffd23f" onclick={() => (adding = true)}><SquarePen size={30} strokeWidth={2.5} /><span class="comic text-lg">Neu erfassen</span></button>
		<a href="/rezepte" class={tile} style="background: #6fdc97"><BookOpen size={30} strokeWidth={2.5} /><span class="comic text-lg">Rezepte</span></a>
		<a href="/bruehungen" class={tile} style="background: #8cc4f7"><History size={30} strokeWidth={2.5} /><span class="comic text-lg">Brühungen</span></a>
	</nav>

	{#if data.again.length}
		<section>
			<h2 class="mb-3">Nochmal brühen</h2>
			<ul class="panel rows overflow-hidden">
				{#each data.again as b (b.id)}
					<li><a href="/bruehen?produkt={b.productId}&methode={b.method}" class="flex items-center gap-3 p-3 active:bg-muted">
						<MethodBadge method={b.method} size={42} />
						<span class="min-w-0 flex-1"><span class="block leading-snug font-extrabold [overflow-wrap:anywhere]">{b.product} {drinkName(b.method, b.params)}</span><span class="figures block truncate text-sm text-muted-foreground">{facts(b)}</span></span>
						<RotateCw size={20} strokeWidth={3} class="shrink-0" />
					</a></li>
				{/each}
			</ul>
		</section>
	{:else}
		<section>
			<h2 class="mb-3">So geht es los</h2>
			<ol class="panel rows">
				{#each steps as s, i (s.title)}
					<li><a href={s.href} class="flex items-center gap-3 p-4 {s.done ? 'text-muted-foreground' : ''}">
						<span class="grid size-10 shrink-0 place-items-center rounded-full border-2 border-foreground font-black text-ink {s.done ? 'bg-success' : 'bg-secondary'}">{#if s.done}<Check size={20} strokeWidth={3.5} />{:else}{i + 1}{/if}</span>
						<span class="flex-1"><span class="block font-extrabold {s.done ? 'line-through' : ''}">{s.title}</span>{#if !s.done}<span class="text-sm text-muted-foreground">{s.text}</span>{/if}</span>
						{#if !s.done}<ArrowRight size={20} strokeWidth={3} />{/if}
					</a></li>
				{/each}
			</ol>
		</section>
		<InstallCard />
	{/if}

	{#if data.open.length}
		<section>
			<div class="mb-3 flex items-center justify-between"><h2>Offene Packungen</h2><Btn size="sm" href="/produkte?zeig=offen">Alle</Btn></div>
			<div class="scroller">{#each data.open as p (p.id)}<div class="w-44"><ProductCard product={p} showBag /></div>{/each}</div>
		</section>
	{/if}

	{#if data.due.length || data.low.length}
		<section aria-label="Zu tun">
			<h2 class="mb-3">Zu tun</h2>
			<div class="panel rows overflow-hidden">
				{#each data.low as p (p.id)}
					<div class="flex min-h-16 items-center gap-3 px-4 py-2"><Package size={22} strokeWidth={2.5} class="shrink-0" /><a href="/produkte/{p.id}" class="min-w-0 flex-1"><span class="block truncate font-extrabold">{p.name}</span><span class="text-sm text-muted-foreground">{p.left ? `Nur noch ${p.left} g` : 'Rechnerisch leer'}</span></a>{#if p.url}<Btn size="sm" href={p.url} target="_blank" rel="noreferrer">Zum Shop</Btn>{/if}</div>
				{/each}
				{#each data.due as c (c.id)}
					<div class="flex min-h-16 items-center gap-3 px-4 py-2"><Sparkles size={22} strokeWidth={2.5} class="shrink-0" /><a href="/pflege" class="min-w-0 flex-1"><span class="block font-extrabold">{c.name}</span><span class="text-sm text-muted-foreground">{c.gear}, {c.label.charAt(0).toLowerCase() + c.label.slice(1)}</span></a>
						<ActionForm action="?/erledigt" class="" done="Erledigt"><input type="hidden" name="id" value={c.id} /><Btn type="submit" size="sm" aria-label="{c.name} erledigt">Erledigt</Btn></ActionForm></div>
				{/each}
			</div>
		</section>
	{/if}
</div>

<Drawer bind:open={adding} title="Neu erfassen">
	<ul class="panel rows overflow-hidden">
		{#each kinds as k (k.label)}<li><a href={k.href} class="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-muted"><k.icon size={24} strokeWidth={2.5} class="shrink-0" /><span class="flex-1"><span class="block text-lg leading-tight font-extrabold">{k.label}</span><span class="text-sm text-muted-foreground">{k.text}</span></span><ArrowRight size={20} strokeWidth={3} /></a></li>{/each}
	</ul>
</Drawer>
