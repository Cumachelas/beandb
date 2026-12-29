<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Plus from '@lucide/svelte/icons/plus';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import BrewForm from '#lib/components/BrewForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import CoffeeArt from '#lib/components/CoffeeArt.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Fresh from '#lib/components/Fresh.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodIcon from '#lib/components/MethodIcon.svelte';
	import RecipeRow from '#lib/components/RecipeRow.svelte';
	import Tips from '#lib/components/Tips.svelte';
	import { roastForName } from '#lib/coffee.ts';
	import { ago } from '#lib/format.ts';
	import { METHOD_LIST, METHODS, type MethodId } from '#lib/methods.ts';

	let { data } = $props();
	const user = $derived(data.user!);
	let q = $state('');
	let recipesOpen = $state(false);
	afterNavigate(() => (recipesOpen = false));

	const link = (extra: Record<string, string | number | null>) => {
		const s = new URLSearchParams(page.url.search);
		for (const [k, v] of Object.entries(extra)) if (v == null) s.delete(k); else s.set(k, String(v));
		return `/bruehen?${s}`;
	};
	const products = $derived(data.step === 'produkt'
		? data.products.filter((p) => `${p.name} ${p.roaster}`.toLowerCase().includes(q.trim().toLowerCase())) : []);

	/** Passt die Methode zur Röstung? Nur ein Hinweis, gewählt werden darf alles. */
	const espressoLike: MethodId[] = ['espresso', 'moka'];
	const fits = (m: MethodId, roastFor: 'filter' | 'espresso' | 'omni' | null) =>
		roastFor != null && (roastFor === 'omni' || (roastFor === 'espresso') === espressoLike.includes(m));
	const methods = $derived.by(() => {
		if (data.step !== 'methode') return [];
		const { used, product } = data;
		const rank = (m: MethodId) => (used.includes(m) ? used.indexOf(m) : fits(m, product.roastFor) ? 50 : 100);
		return METHOD_LIST.filter((m) => user.settings.methods.includes(m.id) || used.includes(m.id)).toSorted((a, b) => rank(a.id) - rank(b.id));
	});
</script>

{#if data.step === 'produkt'}
	<Header title="Welcher Kaffee?" back="/" sub={data.recipe ? `Rezept: ${data.recipe.name}` : undefined} />
	{#if data.products.length}
		{#if data.products.length > 6}<input type="search" class="field mb-4" aria-label="Kaffee suchen" placeholder="Suchen" bind:value={q} />{/if}
		<div class="panel rows overflow-hidden">
			{#each products as p (p.id)}
				<a href={link({ produkt: p.id })} class="flex items-center gap-3 p-2.5 active:bg-muted">
					<CoffeeArt photo={p.photo} id={p.id} roaster={p.roaster} name={p.name} class="size-16 shrink-0 rounded-brutalist border-2 border-foreground" />
					<span class="min-w-0 flex-1"><span class="block truncate text-lg leading-tight font-extrabold">{p.name}</span><span class="block truncate text-sm text-muted-foreground">{p.roaster}</span>
						{#if p.bag}<span class="mt-0.5 block"><Fresh roastDate={p.bag.roastDate} frozen={p.bag.frozen} roastFor={p.roastFor} roast={p.roast} /></span>{/if}</span>
				</a>
			{/each}
		</div>
		<Btn class="mt-5 w-full" href="/produkte/neu?bruehen"><Plus size={20} strokeWidth={3} /> Neuer Kaffee</Btn>
	{:else}
		<Empty title="Erst der Kaffee" text="Erfasse den Kaffee, den du brühst. Name und Hersteller reichen."><Btn variant="default" href="/produkte/neu?bruehen">Kaffee erfassen</Btn></Empty>
	{/if}
{:else if data.step === 'methode'}
	<Header title="Wie brühst du?" back="/bruehen" sub={[data.product.name, data.product.roastFor && (data.product.roastFor === 'omni' ? 'Omni-Röstung' : `für ${roastForName(data.product.roastFor)} geröstet`)].filter(Boolean).join(', ')} />
	<div class="grid grid-cols-2 gap-3">
		{#each methods as m (m.id)}
			<a href={link({ methode: m.id })} class="lift flex min-h-36 flex-col justify-between rounded-brutalist border-2 border-foreground p-4 text-ink" style="background: var(--m-{m.id})">
				<MethodIcon method={m.id} size={46} />
				<span><span class="display block text-2xl">{m.name}</span>{#if data.used.includes(m.id)}<span class="text-sm font-bold">schon gebrüht</span>{:else if fits(m.id, data.product.roastFor)}<span class="text-sm font-bold">passt zur Röstung</span>{/if}</span>
			</a>
		{/each}
	</div>
	<p class="hint mt-5">Fehlt etwas? Unter <a href="/einstellungen" class="font-semibold text-leaf underline decoration-2 underline-offset-4">Einstellungen</a> blendest du weitere Methoden ein.</p>
{:else}
	<Header title={data.product.name} back="/bruehen?produkt={data.product.id}" sub="{METHODS[data.method].name}, {data.product.roaster}" />
	<div class="mb-7 grid gap-4">
		<button type="button" class="panel lift flex min-h-14 items-center gap-3 px-4 py-2 text-left" onclick={() => (recipesOpen = true)}>
			<BookOpen size={22} strokeWidth={2.5} class="shrink-0" />
			<span class="min-w-0 flex-1"><span class="block text-sm text-muted-foreground">{data.recipeName ? 'Rezept' : data.prefill.last ? `Werte vom letzten Mal, ${ago(data.prefill.last.brewedAt)}` : 'Leer gestartet'}</span><span class="block truncate font-extrabold">{data.recipeName ?? 'Rezept wählen'}</span></span>
			<span class="font-bold text-leaf">{data.recipeName ? 'Ändern' : 'Öffnen'}</span>
		</button>
		<Tips tips={data.tips} title="Nach dem letzten Mal" />
	</div>
	{#key data.key}
		<BrewForm method={data.method} productId={data.product.id} recipeId={data.recipeId} grinders={data.grinders} brewers={data.brewers} bags={data.bags} labelFlavors={data.flavors} settings={user.settings}
			target={data.prefill.target} draftKey="beandb:brueh2:{user.id}:{data.key}"
			initial={{ values: data.prefill.values, bagId: data.prefill.bagId, rating: null, balance: null, strength: null, taste: {}, flavors: [], notes: null, photoIds: [], brewedAt: null }} />
	{/key}
	<Drawer bind:open={recipesOpen} title="Rezept wählen">
		<div class="grid gap-6">
			{#if data.recipeName}<Btn href={link({ rezept: null, klassiker: null, gramm: null, methode: data.method, produkt: data.product.id })}>Ohne Rezept weiter</Btn>{/if}
			{#if data.recipes.length}<section><h3 class="mb-2">Eigene</h3><div class="panel rows">{#each data.recipes as r (r.id)}<RecipeRow recipe={r} href={link({ rezept: r.id, klassiker: null, gramm: null, von: null, produkt: data.product.id })} />{/each}</div></section>{/if}
			{#if data.classics.length}<section><h3 class="mb-2">Klassiker</h3><div class="panel rows">{#each data.classics as c (c.slug)}<RecipeRow recipe={c} href={link({ klassiker: c.slug, rezept: null, gramm: null, von: null, produkt: data.product.id })} sub={c.by} />{/each}</div></section>{/if}
			{#if !data.recipes.length && !data.classics.length}<p>Für {METHODS[data.method].name} gibt es noch kein Rezept. Speichere nach dem Brühen deine Werte als eines.</p>{/if}
		</div>
	</Drawer>
{/if}
