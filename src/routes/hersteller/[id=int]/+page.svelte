<script lang="ts">
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Btn from '#lib/components/Btn.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import Header from '#lib/components/Header.svelte';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import RoasterMark from '#lib/components/RoasterMark.svelte';
	import { num } from '#lib/format.ts';

	let { data } = $props();
	const r = $derived(data.roaster);
	const rated = $derived(data.products.filter((p) => p.rating));
	const brews = $derived(data.products.reduce((n, p) => n + p.brews, 0));
</script>

<Header title={r.name} back="/hersteller" sub={r.location ?? undefined}><RoasterMark photo={r.photoIds[0]} name={r.name} size={60} /></Header>
<div class="grid gap-8">
	<dl class="panel grid grid-cols-3 divide-x-2 divide-foreground text-center">
		{#each [['Kaffees', String(data.products.length)], ['Brühungen', String(brews)], ['Ø Note', rated.length ? num(Math.round((rated.reduce((n, p) => n + p.rating!, 0) / rated.length) * 10) / 10) : '–']] as [label, value] (label)}
			<div class="flex flex-col p-3"><dt class="order-2 text-sm text-muted-foreground">{label}</dt><dd class="display figures text-3xl">{value}</dd></div>
		{/each}
	</dl>
	{#if r.notes}<p class="whitespace-pre-line">{r.notes}</p>{/if}
	{#if r.website}<Btn href={r.website} target="_blank" rel="noreferrer"><ExternalLink size={18} strokeWidth={2.75} /> {new URL(r.website).host.replace(/^www\./, '')}</Btn>{/if}
	<section>
		<div class="mb-4 flex items-center justify-between"><h2>Kaffees</h2><Btn size="sm" href="/produkte/neu?hersteller={r.id}"><Plus size={18} strokeWidth={3} /> Kaffee</Btn></div>
		{#if data.products.length}<ul class="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">{#each data.products as p (p.id)}<li><ProductCard product={p} /></li>{/each}</ul>
		{:else}<p class="text-muted-foreground">Noch keine erfasst.</p>{/if}
	</section>
	<div class="flex flex-wrap gap-3 border-t-2 border-border pt-6">
		<Btn href="/hersteller/{r.id}/bearbeiten"><Pencil size={18} strokeWidth={2.75} /> Bearbeiten</Btn>
		<ConfirmButton variant="ghost" title="Hersteller löschen?" text="„{r.name}“ wird für alle gelöscht. Das geht nur, wenn keine Kaffees mehr dranhängen.">Löschen</ConfirmButton>
	</div>
</div>
