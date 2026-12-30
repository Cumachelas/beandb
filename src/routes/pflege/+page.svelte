<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Plus from '@lucide/svelte/icons/plus';
	import { everyText, gearKind, templates } from '#lib/care.ts';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { ago } from '#lib/format.ts';
	import type { CareItem } from '#lib/server/care.ts';

	let { data } = $props();
	const due = $derived(data.cares.filter((c) => c.state.due));
	const later = $derived(data.cares.filter((c) => !c.state.due));

	let open = $state(false);
	let sure = $state(false);
	let gearKey = $state('');
	let draft = $state({ id: 0, name: '', everyDays: null as number | null, everyBrews: null as number | null });
	const gear = $derived(data.gear.find((g) => g.key === gearKey));
	/** Vorschläge, die für dieses Gerät noch fehlen */
	const ideas = $derived(gear ? templates(gear.method).filter((t) => !data.cares.some((c) => c.name === t.name && (gear.method ? c.brewerId : c.grinderId) === gear.id)) : []);
	const payload = $derived(JSON.stringify({ ...draft, [gear?.method ? 'brewerId' : 'grinderId']: gear?.id ?? null }));

	function add() {
		draft = { id: 0, name: '', everyDays: null, everyBrews: null };
		gearKey = data.gear.length === 1 ? data.gear[0]!.key : '';
		sure = false;
		open = true;
	}
	function edit(c: CareItem) {
		draft = { id: c.id, name: c.name, everyDays: c.everyDays, everyBrews: c.everyBrews };
		gearKey = c.grinderId ? `m${c.grinderId}` : `g${c.brewerId}`;
		sure = false;
		open = true;
	}
</script>

{#snippet task(c: CareItem)}
	<li class="panel p-4">
		<div class="flex items-start justify-between gap-3">
			<button type="button" class="min-w-0 flex-1 text-left" onclick={() => edit(c)}>
				<span class="block text-lg leading-tight font-extrabold">{c.name}</span>
				<span class="mt-0.5 block text-sm text-muted-foreground">{c.gear}, {everyText(c)}</span>
				<span class="mt-0.5 block text-sm text-muted-foreground">{c.last ? `Zuletzt ${ago(c.last)}${c.by ? ` von ${c.by}` : ''}` : 'Noch nie abgehakt'}</span>
			</button>
			<ActionForm action="?/erledigt" class="" done="Erledigt"><input type="hidden" name="id" value={c.id} /><Btn type="submit" size="sm" variant={c.state.due ? 'default' : 'outline'} aria-label="{c.name} erledigt"><Check size={18} strokeWidth={3} /> Erledigt</Btn></ActionForm>
		</div>
		<div class="mt-3 h-3 overflow-hidden rounded-full border-2 border-foreground" aria-hidden="true"><div class="h-full {c.state.due ? 'bg-primary' : 'bg-success'}" style="width: {Math.max(4, c.state.progress * 100)}%"></div></div>
		<p class="mt-1.5 text-sm font-bold {c.state.due ? 'text-cherry' : ''}">{c.state.label}</p>
	</li>
{/snippet}

<Header title="Pflege" back="/mehr">{#if data.gear.length}<Btn size="sm" onclick={add}><Plus size={18} strokeWidth={3} /> Aufgabe</Btn>{/if}</Header>
{#if !data.gear.length}
	<Empty title="Erst die Geräte" text="Trag Mühle und Maschine ein. Dann erinnert dich beandb ans Rückspülen, Entkalken und Ausbürsten."><Btn variant="default" href="/geraete">Geräte erfassen</Btn></Empty>
{:else if !data.cares.length}
	<Empty title="Sauber schmeckt besser" text="Altes Kaffeefett wird ranzig. Such dir aus, woran du erinnert werden willst."><Btn variant="default" onclick={add}>Aufgabe anlegen</Btn></Empty>
{:else}
	<div class="grid gap-9">
		{#if due.length}<section><h2 class="mb-3">Jetzt fällig</h2><ul class="grid gap-3">{#each due as c (c.id)}{@render task(c)}{/each}</ul></section>{/if}
		{#if later.length}<section><h2 class="mb-3">Später</h2><ul class="grid gap-3">{#each later as c (c.id)}{@render task(c)}{/each}</ul></section>{/if}
		<p class="hint">Alle Nutzer teilen sich diese Liste. Was im Handbuch deiner Maschine steht, geht immer vor.</p>
	</div>
{/if}

<Drawer bind:open title={draft.id ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}>
	<div class="grid gap-5">
		{#if !draft.id}
			<div><label class="label" for="geraet">Wofür</label>
				<select id="geraet" class="field h-13 font-semibold" bind:value={gearKey}><option value="" disabled>Bitte wählen</option>{#each data.gear as g (g.key)}<option value={g.key}>{g.name} ({gearKind(g.method)})</option>{/each}</select></div>
		{/if}
		{#if ideas.length && !draft.id}
			<div><span class="label">Vorschläge</span><div class="grid gap-2">
				{#each ideas as t (t.name)}<button type="button" class="chip flex-col items-start gap-0 px-3 py-2 text-left" aria-pressed={draft.name === t.name} onclick={() => (draft = { ...draft, name: t.name, everyDays: t.everyDays, everyBrews: null })}><span>{t.name}, {everyText({ everyDays: t.everyDays, everyBrews: null })}</span><span class="text-xs leading-tight font-medium opacity-80">{t.hint}</span></button>{/each}
			</div></div>
		{/if}
		<ActionForm action="?/speichern" class="grid gap-5" done="Gespeichert" ondone={() => (open = false)}>
			{#snippet children(busy)}
				<input type="hidden" name="payload" value={payload} /><input type="hidden" name="id" value={draft.id || ''} />
				<div><label class="label" for="aufgabe">Aufgabe</label><input id="aufgabe" class="field" bind:value={draft.name} required maxlength="80" autocomplete="off" placeholder="z. B. Wasserfilter wechseln" /></div>
				<div class="grid grid-cols-2 gap-3">
					<Stepper label="Alle … Tage" step={1} start={30} min={1} max={3650} bind:value={draft.everyDays} />
					<Stepper label="Alle … Brühungen" step={10} start={100} min={1} max={100000} bind:value={draft.everyBrews} />
				</div>
				<p class="hint -mt-2">Eines reicht. Bei beiden zählt, was zuerst kommt.</p>
				<Btn type="submit" variant="default" size="lg" disabled={busy}>Speichern</Btn>
			{/snippet}
		</ActionForm>
		{#if draft.id}
			<div class="flex flex-wrap items-center justify-between gap-2">
				{#if data.cares.find((c) => c.id === draft.id)?.last}<ActionForm action="?/zurueck" class="" done="Zurückgenommen" ondone={() => (open = false)}><input type="hidden" name="id" value={draft.id} /><Btn type="submit" size="sm">Letztes Abhaken zurücknehmen</Btn></ActionForm>{/if}
				{#if sure}<ActionForm action="?/loeschen" class="" done="Gelöscht" ondone={() => (open = false)}><input type="hidden" name="id" value={draft.id} /><Btn type="submit" size="sm" variant="destructive">Wirklich löschen</Btn></ActionForm>{:else}<Btn size="sm" variant="ghost" onclick={() => (sure = true)}>Löschen</Btn>{/if}
			</div>
		{/if}
	</div>
</Drawer>
