<script lang="ts">
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Header from '#lib/components/Header.svelte';
	import { ago, clock, dateTime, num } from '#lib/format.ts';

	let { data, form } = $props();
	const s = $derived(data.storage);
	const share = $derived(Math.min(1, s.photos / s.limit));
	const tight = $derived(share >= 0.9 || (s.free != null && s.free < 1e9));
	const b = $derived(data.backup);
	const size = (n: number) => (n >= 1e9 ? `${num(Math.round(n / 1e8) / 10)} GB` : n >= 1e6 ? `${num(Math.round(n / 1e5) / 10)} MB` : `${Math.ceil(n / 1000)} KB`);
	const kinds = { hand: 'Von Hand', 'vor-update': 'Vor einem Update', 'vor-restore': 'Vor dem Zurückspielen' };
	const kind = (name: string) => Object.entries(kinds).find(([k]) => name.startsWith(`beandb-${k}-`))?.[1] ?? 'Täglich';
	const rows = $derived([
		['Version', data.version], ['Läuft seit', dateTime(data.since)], ['Arbeitsspeicher', size(data.memory)], ['Node', data.node], 
		['Brühungen aller Nutzer', String(data.brews)], ['Kaffees', String(data.products)], ['Fotos', String(data.photos)]
	]);
</script>

<Header title="System" />
<div class="grid gap-9">
	<section class="grid gap-3">
		<h2>Backup</h2>
		<div class="panel grid gap-3 p-4 {b.failed || b.late ? 'bg-destructive! text-destructive-foreground' : ''}">
			<p class="text-lg font-extrabold">{b.last ? `Zuletzt ${ago(b.last.at)}, ${clock(b.last.at)}` : 'Noch keines vorhanden'}</p>
			{#if b.failed}<p class="font-semibold">Fehlgeschlagen {ago(b.failed.at)}: {b.failed.message}</p>
			{:else if !b.last}<p class="font-semibold">Das erste entsteht in der Nacht ab 3 Uhr. Oder sichere gleich jetzt.</p>
			{:else if b.late}<p class="font-semibold">Das letzte Backup ist zu lange her. Sichere jetzt und schau ins Protokoll.</p>
			{:else}<p>Geprüft und lesbar. Täglich ab 3 Uhr entsteht ein neues, 14 bleiben.</p>{/if}
		</div>
		<ActionForm action="?/sichern" done="Gesichert">{#snippet children(busy)}<Btn type="submit" variant="default" disabled={busy}>{busy ? 'Sichert …' : 'Jetzt sichern'}</Btn>{/snippet}</ActionForm>
		{#if b.list.length}
			<ul class="panel rows">{#each b.list as x (x.name)}<li class="flex items-baseline justify-between gap-3 px-4 py-2.5"><span class="min-w-0"><span class="block font-bold">{dateTime(x.at)}</span><span class="block text-sm break-all text-muted-foreground">{x.name}</span></span><span class="shrink-0 text-right text-sm"><span class="block">{kind(x.name)}</span><span class="figures text-muted-foreground">{size(x.size)}</span></span></li>{/each}</ul>
		{/if}
		<p class="hint">Die Backups liegen im selben Container. Nimm ihn zusätzlich in den Backup-Job von Proxmox auf. Zurückspielen geht im Container mit <code class="font-bold">beandb restore</code>.</p>
	</section>
	<section class="grid gap-3">
		<h2>Speicher</h2>
		<div class="panel grid gap-3 p-4">
			<div class="flex items-baseline justify-between gap-3"><span class="font-extrabold">Fotos</span><span class="figures font-bold">{size(s.photos)} von {size(s.limit)}</span></div>
			<div class="h-4 overflow-hidden rounded-full border-2 border-foreground" role="meter" aria-label="Belegter Fotospeicher" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}><div class="h-full {share >= 0.9 ? 'bg-primary' : 'bg-foreground'}" style="width: max(2px, {share * 100}%)"></div></div>
			<dl class="grid gap-1.5">{#each [['Datenbank', size(data.dbSize)], ['Backups', size(s.backups)], ['Frei auf der Platte', s.free == null ? '–' : size(s.free)]] as [label, value] (label)}<div class="flex justify-between gap-4"><dt class="text-muted-foreground">{label}</dt><dd class="figures font-bold">{value}</dd></div>{/each}</dl>
			{#if tight}<p class="font-semibold text-cherry">Der Platz wird knapp. Räum auf, lösche alte Fotos oder vergrössere die Platte des Containers.</p>{/if}
		</div>
		<ActionForm action="?/aufraeumen">{#snippet children(busy)}<Btn type="submit" disabled={busy}>{busy ? 'Räumt auf …' : 'Aufräumen'}</Btn>{/snippet}</ActionForm>
		{#if form && 'removed' in form}<p role="status" class="font-semibold text-leaf">{form.removed ? `${form.removed} überflüssige Bilddateien gelöscht.` : 'Schon sauber, nichts zu löschen.'}</p>{/if}
		<p class="hint">Entfernt Bilder, die zu keinem Eintrag und keinem Backup mehr gehören. Das passiert auch jede Nacht. Die Grenze für Fotos steht als <code class="font-bold">PHOTO_LIMIT_MB</code> im Dienst.</p>
	</section>
	<section><h2 class="mb-3">Zustand</h2><dl class="panel rows">{#each rows as [label, value] (label)}<div class="flex justify-between gap-4 px-4 py-2.5"><dt class="text-muted-foreground">{label}</dt><dd class="figures text-right font-bold">{value}</dd></div>{/each}</dl></section>
</div>
