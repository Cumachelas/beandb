<script lang="ts">
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Header from '#lib/components/Header.svelte';
	import { ago, clock, dateTime, num } from '#lib/format.ts';

	let { data } = $props();
	const b = $derived(data.backup);
	const size = (n: number) => (n >= 1e6 ? `${num(Math.round(n / 1e5) / 10)} MB` : `${Math.ceil(n / 1000)} KB`);
	const kinds = { hand: 'Von Hand', 'vor-update': 'Vor einem Update', 'vor-restore': 'Vor dem Zurückspielen' };
	const kind = (name: string) => Object.entries(kinds).find(([k]) => name.startsWith(`beandb-${k}-`))?.[1] ?? 'Täglich';
	const rows = $derived([
		['Version', data.version], ['Läuft seit', dateTime(data.since)], ['Arbeitsspeicher', size(data.memory)], ['Node', data.node], ['Datenbank', size(data.dbSize)],
		['Brühungen aller Nutzer', String(data.brews)], ['Kaffees', String(data.products)], ['Fotos', String(data.photos)]
	]);
</script>

<Header title="System" back="/mehr" />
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
	<section><h2 class="mb-3">Zustand</h2><dl class="panel rows">{#each rows as [label, value] (label)}<div class="flex justify-between gap-4 px-4 py-2.5"><dt class="text-muted-foreground">{label}</dt><dd class="figures text-right font-bold">{value}</dd></div>{/each}</dl></section>
</div>
