<script lang="ts">
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Pencil from '@lucide/svelte/icons/pencil';
	import BrewRow from '#lib/components/BrewRow.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import CupArt from '#lib/components/CupArt.svelte';
	import Gallery from '#lib/components/Gallery.svelte';
	import Header from '#lib/components/Header.svelte';

	let { data } = $props();
	const c = $derived(data.cup);
</script>

<Header title={c.name} back="/tassen" />
<div class="grid gap-7">
	{#if c.photoIds.length}<Gallery ids={c.photoIds} alt="Foto der Tasse" />{:else}<CupArt photo={null} id={c.id} class="panel aspect-4/3 w-full" />{/if}
	{#if c.origin}<p class="flex items-start gap-2 text-lg font-bold"><MapPin size={22} strokeWidth={2.5} class="mt-0.5 shrink-0" /><span><span class="sr-only">Herkunft: </span>{c.origin}</span></p>{/if}
	{#if c.notes}<p class="whitespace-pre-line">{c.notes}</p>{/if}
	<section>
		<h2 class="mb-3">Daraus getrunken</h2>
		{#if data.brews.length}<div class="panel rows overflow-hidden">{#each data.brews as b (b.id)}<BrewRow brew={b} showProduct showBy={b.userId !== data.userId} />{/each}</div>
		{:else}<p class="text-muted-foreground">Noch nichts. Beim Brühen kannst du die Tasse antippen.</p>{/if}
	</section>
	<div class="flex flex-wrap gap-3 border-t-2 border-border pt-6">
		<Btn href="/tassen/{c.id}/bearbeiten"><Pencil size={18} strokeWidth={2.75} /> Bearbeiten</Btn>
		<ConfirmButton variant="ghost" title="Tasse löschen?" text="„{c.name}“ wird für alle gelöscht. Die Brühungen bleiben, nur ohne Tasse.">Löschen</ConfirmButton>
	</div>
</div>
