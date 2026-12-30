<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Heart from '@lucide/svelte/icons/heart';
	import Snowflake from '@lucide/svelte/icons/snowflake';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import { Sticker } from '@neobr/svelte/sticker';
	import { enhance } from '$app/forms';
	import { advice } from '#lib/advice.ts';
	import { bagLeft, originText, processText, restDays, roastForName, roastName } from '#lib/coffee.ts';
	import PackageOpen from '@lucide/svelte/icons/package-open';
	import Scale from '@lucide/svelte/icons/scale';
	import Store from '@lucide/svelte/icons/store';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import BagSheet from '#lib/components/BagSheet.svelte';
	import BrewRow from '#lib/components/BrewRow.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import CoffeeArt from '#lib/components/CoffeeArt.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import DialLog from '#lib/components/DialLog.svelte';
	import Fresh from '#lib/components/Fresh.svelte';
	import Gallery from '#lib/components/Gallery.svelte';
	import Header from '#lib/components/Header.svelte';
	import RestSheet from '#lib/components/RestSheet.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';
	import RoastScale from '#lib/components/RoastScale.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { ago, beanAge, francs, isoDate, num } from '#lib/format.ts';
	import type { MethodId } from '#lib/methods.ts';
	import type { Bag } from '#lib/server/repo.ts';

	let { data } = $props();
	const p = $derived(data.product);
	const methods = $derived([...new Set(data.brews.map((b) => b.method))]);
	let picked = $state<MethodId | null>(null);
	const method = $derived(picked && methods.includes(picked) ? picked : methods[0]);
	const rated = $derived(data.brews.filter((b) => b.rating));
	const mean = $derived(rated.length ? rated.reduce((n, b) => n + b.rating!, 0) / rated.length : null);
	// Offene zuerst, darunter die noch verschlossenen
	const stock = $derived(p.bags.filter((b) => !b.finishedAt).sort((a, b) => Number(!!b.openedAt) - Number(!!a.openedAt)));
	const oldBags = $derived(p.bags.filter((b) => b.finishedAt));

	let sheet = $state<{ open: boolean; bag: Bag | null }>({ open: false, bag: null });
	const edit = (bag: Bag | null) => (sheet = { open: true, bag });
	let rest = $state<{ open: boolean; bag: Bag | null }>({ open: false, bag: null });

	const facts = $derived.by(() => {
		const rows: [string, string][] = [];
		if (p.kind) rows.push(['Art', p.kind === 'blend' ? 'Blend' : 'Single Origin']);
		if (p.origins.length === 1) {
			const o = p.origins[0]!;
			for (const [label, v] of [['Herkunft', originText(o)], ['Farm, Produzent', o.farm], ['Höhe', o.altitude && `${o.altitude} m ü. M.`], ['Varietät', o.varieties?.join(', ')], ['Aufbereitung', o.process]] as const) if (v) rows.push([label, v]);
		}
		if (p.decaf) rows.push(['Koffein', 'entkoffeiniert']);
		return rows;
	});
</script>

{#snippet mark(kind: 'favorit' | 'wunsch', on: boolean, label: string)}
	<form method="POST" action="?/merken" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
		<input type="hidden" name="art" value={kind} />
		<button aria-label={label} aria-pressed={on} class="panel grid size-11 place-items-center {on ? 'text-ink' : ''}" style={on ? `background: ${kind === 'favorit' ? '#ff6347' : '#ffd23f'}` : undefined}>
			{#if kind === 'favorit'}<Heart size={20} strokeWidth={2.75} fill={on ? 'currentColor' : 'none'} />{:else}<Bookmark size={20} strokeWidth={2.75} fill={on ? 'currentColor' : 'none'} />{/if}
		</button>
	</form>
{/snippet}

<Header title={p.name} back="/produkte">
	{@render mark('wunsch', p.wish, 'Auf die Wunschliste')}
	{@render mark('favorit', p.favorite, 'Favorit')}
</Header>

<div class="grid gap-8">
	<section class="grid gap-4">
		<div class="relative">
			{#if p.photoIds.length}<Gallery ids={p.photoIds} alt={p.name} />{:else}<CoffeeArt photo={null} id={p.id} roaster={p.roaster} name={p.name} class="aspect-[2/1] w-full rounded-brutalist border-2 border-foreground" />{/if}
			{#if p.roastFor}<div class="pointer-events-none absolute -right-1 bottom-2"><Sticker rotation={-5} variant="secondary" class="px-3 py-1 text-xl tracking-normal normal-case">{p.roastFor === 'omni' ? 'Omni: Filter + Espresso' : `Für ${roastForName(p.roastFor)}`}</Sticker></div>{/if}
		</div>
		<div class="flex flex-wrap items-center justify-between gap-3">
			<Btn size="sm" href="/hersteller/{p.roasterId}"><Store size={18} strokeWidth={2.75} /> {p.roaster}</Btn>
			{#if mean}<span class="flex items-center gap-2 font-bold"><Stars value={mean} size={20} /><span class="figures">{num(Math.round(mean * 10) / 10)}</span></span>{/if}
		</div>
		{#if p.flavors.length}<ul class="flex flex-wrap gap-2">{#each p.flavors as f (f)}<li class="rounded-full border-2 border-foreground bg-card px-3 py-1 font-semibold">{f}</li>{/each}</ul>{/if}
		<Btn variant="default" size="lg" href="/bruehen?produkt={p.id}">Jetzt brühen</Btn>
	</section>

	<section>
		<div class="mb-3 flex items-center justify-between"><h2>Packungen</h2><Btn size="sm" onclick={() => edit(null)}><Plus size={18} strokeWidth={3} /> {p.bags.length ? 'Nachgekauft' : 'Packung'}</Btn></div>
		{#if stock.length}
			<ul class="grid gap-3">
				{#each stock as b (b.id)}
					{const age = $derived(beanAge(b, Date.now()))}
					{const left = $derived(bagLeft(b))}
					<li class="panel p-4 {b.openedAt ? '' : 'border-dashed'}">
						<div class="flex items-start justify-between gap-3">
							<div>
								<p class="text-lg font-extrabold">{b.roastDate ? `Geröstet ${isoDate(b.roastDate)}` : 'Ohne Röstdatum'}</p>
								<p class="text-muted-foreground">{[age != null ? (age === 0 ? 'heute' : age === 1 ? '1 Tag alt' : `${age} Tage alt`) : '', b.weight ? `${num(b.weight)} g` : '', b.price != null ? francs(b.price) : '', b.frozenAt ? (b.thawedAt ? `war eingefroren bis ${isoDate(b.thawedAt)}` : `im Gefrierfach seit ${isoDate(b.frozenAt)}`) : '', b.openedAt ? `offen seit ${ago(b.openedAt).replace(/^vor/, '')}` : ''].filter(Boolean).join(', ')}</p>
							</div>
							<span class="flex shrink-0 flex-col items-end gap-1.5">{#if !b.openedAt}<span class="rounded-[4px] border-2 border-foreground px-2 text-sm font-bold">Zu</span>{/if}<Fresh bag={b} roastFor={p.roastFor} roast={p.roast} /></span>
						</div>
						{#if b.openedAt && left != null && b.weight}
							<div class="mt-3 h-4 overflow-hidden rounded-full border-2 border-foreground"><div class="h-full bg-foreground" style="width: {(left / b.weight) * 100}%"></div></div>
							<p class="figures mt-1.5 text-sm font-semibold">{left < 1 ? 'Rechnerisch leer' : `noch ${num(Math.round(left))} g`}{left >= 1 && b.brewCount && b.used ? `, reicht für etwa ${Math.floor(left / (b.used / b.brewCount))} Brühungen` : ''}</p>
						{/if}
						<div class="mt-3 flex flex-wrap gap-2">
							{#if b.openedAt}
								<Btn size="sm" onclick={() => (rest = { open: true, bag: b })}><Scale size={17} strokeWidth={2.75} /> Restmenge</Btn>
								<ActionForm action="?/leer" class="" done="Als leer markiert"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="leer" value="1" /><Btn size="sm" type="submit">Ist leer</Btn></ActionForm>
							{:else}<ActionForm action="?/oeffnen" class="" done="Geöffnet"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="auf" value="1" /><Btn size="sm" variant="secondary" type="submit"><PackageOpen size={17} strokeWidth={2.75} /> Öffnen</Btn></ActionForm>{/if}
							{#if !b.thawedAt}<ActionForm action="?/gefrieren" class="" done={b.frozenAt ? 'Aufgetaut' : 'Eingefroren'}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="rein" value={b.frozenAt ? '0' : '1'} /><Btn size="sm" type="submit"><Snowflake size={17} strokeWidth={2.75} /> {b.frozenAt ? 'Auftauen' : 'Einfrieren'}</Btn></ActionForm>{/if}
							<Btn size="sm" onclick={() => edit(b)}>Bearbeiten</Btn>
						</div>
					</li>
				{/each}
			</ul>
		{:else}<p class="text-muted-foreground">Keine da. Mit Röstdatum und Inhalt siehst du, wie frisch er ist und wie viel bleibt.</p>{/if}
		{#if oldBags.length}
			<h3 class="mt-5 mb-2">Leer</h3>
			<ul class="panel rows">{#each oldBags as b (b.id)}<li><button type="button" class="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left active:bg-muted" onclick={() => edit(b)}><span class="font-semibold">{b.roastDate ? `Geröstet ${isoDate(b.roastDate)}` : 'Ohne Röstdatum'}</span><span class="figures text-muted-foreground">{b.brewCount} {b.brewCount === 1 ? 'Brühung' : 'Brühungen'}</span></button></li>{/each}</ul>
		{/if}
	</section>

	{#if method}
		<section>
			<h2 class="mb-3">Einstellen</h2>
			<DialLog brews={data.brews.filter((b) => b.method === method)} {method} {methods} onpick={(m) => (picked = m)} tips={advice(method, data.brews.find((b) => b.method === method)!)} />
		</section>
	{/if}

	{#if facts.length || p.roast || p.origins.length > 1}
		<section>
			<h2 class="mb-3">Steckbrief</h2>
			<dl class="panel rows">
				{#if p.roast}<div class="flex items-center justify-between gap-4 px-4 py-2"><dt class="text-muted-foreground">Röstung</dt><dd class="flex items-center gap-2 font-bold"><span class="hidden min-[360px]:inline"><RoastScale value={p.roast} /></span>{roastName(p.roast)}</dd></div>{/if}
				{#each facts as [label, value] (label)}<div class="flex justify-between gap-4 px-4 py-2.5"><dt class="shrink-0 text-muted-foreground">{label}</dt><dd class="text-right font-bold">{value}</dd></div>{/each}
			</dl>
			{#if p.origins.length > 1}
				<ul class="panel rows mt-3">{#each p.origins as o, i (i)}<li class="flex justify-between gap-3 px-4 py-3"><span><strong>{originText(o) || `Bohne ${i + 1}`}</strong><span class="block text-sm text-muted-foreground">{[processText([o]), o.varieties?.join(', '), o.farm, o.altitude && `${o.altitude} m`].filter(Boolean).join(', ')}</span></span>{#if o.percent}<span class="figures text-lg font-black">{num(o.percent)} %</span>{/if}</li>{/each}</ul>
			{/if}
		</section>
	{/if}

	{#if p.notes}<section><h2 class="mb-2">Notiz</h2><p class="whitespace-pre-line">{p.notes}</p></section>{/if}
	{#if p.url}<Btn href={p.url} target="_blank" rel="noreferrer"><ExternalLink size={18} strokeWidth={2.75} /> Zum Shop</Btn>{/if}

	{#if data.recipes.length}
		<section><h2 class="mb-3">Rezepte dafür</h2><div class="panel rows overflow-hidden">{#each data.recipes as r (r.id)}<RecipeRow recipe={r} href="/rezepte/{r.id}" />{/each}</div></section>
	{/if}
	{#if data.brews.length}
		<section><div class="mb-3 flex items-center justify-between"><h2>Deine Brühungen</h2>{#if data.brews.length > 5}<Btn size="sm" href="/bruehungen?produkt={p.id}&wer=meine">Alle {data.brews.length}</Btn>{/if}</div>
			<div class="panel rows overflow-hidden">{#each data.brews.slice(0, 5) as b (b.id)}<BrewRow brew={b} />{/each}</div>
		</section>
	{/if}
	{#if data.shared.length}
		<section><h2 class="mb-3">So brühen andere</h2><div class="panel rows overflow-hidden">{#each data.shared as b (b.id)}<BrewRow brew={b} showBy />{/each}</div></section>
	{/if}

	<div class="flex flex-wrap gap-3 border-t-2 border-border pt-6">
		<Btn href="/produkte/{p.id}/bearbeiten"><Pencil size={18} strokeWidth={2.75} /> Bearbeiten</Btn>
		<ConfirmButton variant="ghost" title="Kaffee löschen?" text="„{p.name}“ wird mit Fotos und Packungen für alle gelöscht. Das lässt sich nicht rückgängig machen.">Löschen</ConfirmButton>
	</div>
</div>

<BagSheet bind:open={sheet.open} bag={sheet.bag} last={p.bags[0]} ready={restDays(p.roastFor, p.roast)} />
<RestSheet bind:open={rest.open} bag={rest.bag} />
