<!-- Holt Name, Herkunft, Aromen und Foto von der Shop-Seite des Herstellers -->
<script lang="ts" module>
	import type { ShopCoffee } from '#lib/shop.ts';
	export interface ShopResult { url: string; photoId: string | null; coffee: Omit<ShopCoffee, 'image'> }
</script>

<script lang="ts">
	import Link from '@lucide/svelte/icons/link';
	import { untrack } from 'svelte';
	import Btn from './Btn.svelte';

	let { link = '', onfill }: { link?: string; onfill: (r: ShopResult) => string[] } = $props();
	let url = $state(untrack(() => link));
	let busy = $state(false);
	let error = $state('');
	let got = $state<string[] | null>(null);

	async function load(e: SubmitEvent) {
		e.preventDefault();
		if (busy || !url.trim()) return;
		busy = true;
		error = '';
		got = null;
		try {
			const res = await fetch('/api/shop', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
			const data = await res.json();
			if (res.ok) got = onfill(data);
			else error = data.error ?? 'Das hat nicht geklappt.';
		} catch {
			error = 'Keine Verbindung zum Server.';
		}
		busy = false;
	}
</script>

<form class="panel grid gap-3 p-4" onsubmit={load}>
	<div>
		<label class="label flex items-center gap-2" for="shoplink"><Link size={18} strokeWidth={2.75} /> Aus dem Shop übernehmen</label>
		<input id="shoplink" class="field" type="text" inputmode="url" bind:value={url} maxlength="500" placeholder="Link zum Kaffee einfügen" autocomplete="off" autocapitalize="off" spellcheck="false" />
	</div>
	<Btn type="submit" disabled={busy || !url.trim()}>{busy ? 'Liest die Seite …' : 'Angaben holen'}</Btn>
	<div role="status">
		{#if got?.length}<p class="font-semibold text-leaf">Übernommen: {got.join(', ')}. Schau kurz drüber, ob alles stimmt.</p>
		{:else if got}<p class="font-semibold">Nichts Neues gefunden. Deine Eingaben sind unverändert.</p>{/if}
	</div>
	{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
</form>
