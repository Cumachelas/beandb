<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import Btn from '#lib/components/Btn.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { page } from '$app/state';
	import { PARTS, partText, scaleText } from '#lib/grind.ts';
	import { METHOD_LIST, METHODS, type MethodId } from '#lib/methods.ts';
	import { notify } from '#lib/notify.svelte.ts';

	let { data } = $props();
	const empty = { id: 0, name: '', parts: 1 as number | null, min: null as number | null, max: null as number | null, method: 'espresso' as MethodId | null, notes: '' as string | null, used: 0 };
	let kind = $state<'muehle' | 'geraet'>('muehle');
	let open = $state(false);
	let draft = $state({ ...empty });
	let error = $state('');
	let sure = $state(false);

	function edit(k: typeof kind, item: Partial<typeof empty> = {}) {
		kind = k;
		draft = { ...empty, ...item };
		error = '';
		sure = false;
		open = true;
	}
	// Vom Startbildschirm direkt zum leeren Formular
	onMount(() => {
		const k = page.url.searchParams.get('neu');
		if (k === 'muehle' || k === 'geraet') edit(k);
	});
	const uses = (n: number) => (n ? `${n} ${n === 1 ? 'Brühung' : 'Brühungen'}` : 'noch nicht benutzt');
</script>

<Header title="Mühlen und Geräte" />
<div class="grid gap-9">
	<section>
		<div class="mb-3 flex items-center justify-between"><h2>Mühlen</h2><Btn size="sm" onclick={() => edit('muehle')}><Plus size={18} strokeWidth={3} /> Mühle</Btn></div>
		{#if data.grinders.length}
			<ul class="panel rows overflow-hidden">{#each data.grinders as g (g.id)}<li><button type="button" class="flex min-h-16 w-full items-center justify-between gap-3 px-4 py-2 text-left active:bg-muted" onclick={() => edit('muehle', g)}><span><span class="block font-extrabold">{g.name}</span><span class="text-sm text-muted-foreground">{[scaleText(g), uses(g.used)].filter(Boolean).join(', ')}</span></span><span class="font-bold text-leaf">Ändern</span></button></li>{/each}</ul>
		{:else}<p class="text-muted-foreground">Mit einer Mühle merkt sich beandb den Mahlgrad pro Kaffee.</p>{/if}
	</section>
	<section>
		<div class="mb-3 flex items-center justify-between"><h2>Maschinen, Dripper, Kannen</h2><Btn size="sm" onclick={() => edit('geraet')}><Plus size={18} strokeWidth={3} /> Gerät</Btn></div>
		{#if data.brewers.length}
			<ul class="panel rows overflow-hidden">{#each data.brewers as g (g.id)}<li><button type="button" class="flex w-full items-center gap-3 p-3 text-left active:bg-muted" onclick={() => edit('geraet', g)}><MethodBadge method={g.method} size={42} /><span class="flex-1"><span class="block font-extrabold">{g.name}</span><span class="text-sm text-muted-foreground">{METHODS[g.method].name}, {uses(g.used)}</span></span><span class="font-bold text-leaf">Ändern</span></button></li>{/each}</ul>
		{:else}<p class="text-muted-foreground">Freiwillig, nützlich bei mehreren Drippern oder Maschinen.</p>{/if}
	</section>
</div>

<Drawer bind:open title={kind === 'muehle' ? (draft.id ? 'Mühle bearbeiten' : 'Neue Mühle') : draft.id ? 'Gerät bearbeiten' : 'Neues Gerät'}>
	<form method="POST" action="?/speichern" class="grid gap-5" {@attach enhance(({ formData }) => {
		formData.set('payload', JSON.stringify($state.snapshot(draft)));
		return async ({ result, update }) => {
			if (result.type === 'failure') error = String(result.data?.error);
			else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
			else { open = false; await update(); notify.ok('Gespeichert'); }
		};
	})}>
		<input type="hidden" name="art" value={kind} />
		<input type="hidden" name="id" value={draft.id || ''} />
		<div><label class="label" for="name">Name</label><input id="name" class="field" bind:value={draft.name} required maxlength="80" autocomplete="off" placeholder={kind === 'muehle' ? 'z. B. Comandante C40' : 'z. B. Hario V60 Keramik'} /></div>
		{#if kind === 'muehle'}
			<Chips label="Schrittweite" cols={4} options={PARTS.map((n) => ({ value: n, label: partText(n) }))} bind:value={draft.parts} />
			<div><div class="grid grid-cols-2 gap-3"><Stepper label="Skala von" step={1} start={0} max={10000} bind:value={draft.min} /><Stepper label="Skala bis" step={1} start={40} max={10000} bind:value={draft.max} /></div>
				<p class="hint mt-1.5">Steht der Ring zwischen zwei Zahlen dreimal ein, ist die Schrittweite 1/3.</p></div>
		{:else}
			<Chips label="Wofür" cols={2} required options={METHOD_LIST.map((m) => ({ value: m.id, label: m.name }))} bind:value={draft.method} />
		{/if}
		<div><label class="label" for="notiz">Notiz</label><textarea id="notiz" class="field" rows="2" maxlength="500" bind:value={draft.notes}></textarea></div>
		{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
		<Btn type="submit" variant="default" size="lg">Speichern</Btn>
	</form>
	{#if draft.id}
		<form method="POST" action="?/loeschen" class="mt-4 text-right" {@attach enhance(() => async ({ result, update }) => {
			if (result.type === 'failure') error = String(result.data?.error);
			else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
			else { open = false; await update(); notify.ok('Gelöscht'); }
		})}>
			<input type="hidden" name="art" value={kind} /><input type="hidden" name="id" value={draft.id} />
			{#if sure}<Btn type="submit" size="sm" variant="destructive">Wirklich löschen</Btn>{:else}<Btn size="sm" variant="ghost" onclick={(e: MouseEvent) => { e.preventDefault(); sure = true; }}>Löschen</Btn>{/if}
		</form>
	{/if}
</Drawer>
