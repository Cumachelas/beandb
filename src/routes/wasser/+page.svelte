<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import Header from '#lib/components/Header.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { num } from '#lib/format.ts';
	import type { Water } from '#lib/server/water.ts';
	import { dilute, fromPpm, TARGET, toPpm, UNITS, waterVerdict, type Unit } from '#lib/water.ts';

	let { data } = $props();
	let unit = $state<Unit>('°fH');
	const show = (v: number | null) => (v == null ? '–' : num(fromPpm(v, unit)));
	const range = (r: readonly [number, number]) => `${num(fromPpm(r[0], unit))} bis ${num(fromPpm(r[1], unit))} ${unit}`;

	let open = $state(false);
	let sure = $state(false);
	let draft = $state({ id: 0, name: '', gh: null as number | null, kh: null as number | null, notes: '' as string | null });
	function edit(w?: Water) {
		draft = w ? { id: w.id, name: w.name, gh: w.gh, kh: w.kh, notes: w.notes } : { id: 0, name: '', gh: null, kh: null, notes: '' };
		sure = false;
		open = true;
	}
	const step = $derived(unit === 'mg/l' ? 5 : 0.5);
	const inUnit = (key: 'gh' | 'kh') => (draft[key] == null ? null : fromPpm(draft[key]!, unit));
	const set = (key: 'gh' | 'kh', v: number | null | undefined) => (draft[key] = v == null ? null : toPpm(v, unit));
</script>

<Header title="Wasser" back="/mehr"><Btn size="sm" onclick={() => edit()}><Plus size={18} strokeWidth={3} /> Wasser</Btn></Header>
<div class="grid gap-8">
	<Chips label="Einheit" cols={3} required options={UNITS.map((u) => ({ value: u, label: u }))} bind:value={unit} />
	{#if data.waters.length}
		<ul class="grid gap-4">
			{#each data.waters as w (w.id)}
				{const mix = $derived(dilute(w.gh, w.kh))}
				<li class="panel p-4">
					<div class="flex items-start justify-between gap-3"><h2>{w.name}</h2><button type="button" class="-my-2 min-h-11 font-bold text-leaf" onclick={() => edit(w)}>Ändern</button></div>
					<dl class="mt-2 grid grid-cols-2 gap-3">
						{#each [['Gesamthärte (GH)', w.gh], ['Karbonathärte (KH)', w.kh]] as [label, v] (label)}<div class="flex flex-col"><dt class="order-2 text-sm text-muted-foreground">{label}</dt><dd class="figures text-2xl font-black">{show(v as number | null)} <span class="text-base font-bold">{v == null ? '' : unit}</span></dd></div>{/each}
					</dl>
					{#each waterVerdict(w.gh, w.kh) as t (t)}<p class="mt-2 font-semibold">{t}</p>{/each}
					{#if mix}<p class="mt-3 rounded-brutalist border-2 border-foreground bg-secondary p-3 font-medium text-secondary-foreground">Für 1 Liter: <strong>{num(mix.tapPerLitre)} ml</strong> davon und <strong>{num(1000 - mix.tapPerLitre)} ml</strong> entmineralisiertes Trinkwasser. Ergibt KH {show(mix.kh)}{mix.gh == null ? '' : ` und GH ${show(mix.gh)}`} {unit}.</p>{/if}
					{#if w.notes}<p class="mt-2 whitespace-pre-line text-muted-foreground">{w.notes}</p>{/if}
				</li>
			{/each}
		</ul>
	{:else}<p>Kaffee ist fast nur Wasser. Trag dein Leitungswasser ein, die Härte steht auf der Website deiner Gemeinde. beandb sagt dir, ob es passt und wie du es verdünnst.</p>{/if}
	<section class="panel p-4">
		<h2 class="mb-2">Was gut passt</h2>
		<p><strong>GH {range(TARGET.gh)}</strong> löst die Aromen aus dem Kaffee.</p>
		<p class="mt-1"><strong>KH {range(TARGET.kh)}</strong> bremst die Säure, ohne sie zu schlucken.</p>
		<p class="hint mt-3">Richtwerte, die Quellen streuen. Reines destilliertes Wasser gehört nicht in die Maschine: Es kann Metall angreifen, und manche Füllstandsensoren erkennen es nicht. Halte dich an die Angaben des Herstellers.</p>
	</section>
	<p class="hint">Deine Wasser kannst du beim Brühen unter „Mehr Details“ auswählen.</p>
</div>

<Drawer bind:open title={draft.id ? 'Wasser bearbeiten' : 'Neues Wasser'}>
	<ActionForm action="?/speichern" class="grid gap-5" done="Gespeichert" ondone={() => (open = false)}>
		{#snippet children(busy)}
			<input type="hidden" name="payload" value={JSON.stringify(draft)} /><input type="hidden" name="id" value={draft.id || ''} />
			<div><label class="label" for="name">Name</label><input id="name" class="field" bind:value={draft.name} required maxlength="60" autocomplete="off" placeholder="z. B. Leitung Zürich" /></div>
			<Chips label="Einheit" cols={3} required options={UNITS.map((u) => ({ value: u, label: u }))} bind:value={unit} />
			<div class="grid grid-cols-2 gap-3">
				<Stepper label="Gesamthärte" {step} start={fromPpm(150, unit)} max={1000} bind:value={() => inUnit('gh'), (v) => set('gh', v)} />
				<Stepper label="Karbonathärte" {step} start={fromPpm(130, unit)} max={1000} bind:value={() => inUnit('kh'), (v) => set('kh', v)} />
			</div>
			<div><label class="label" for="notiz">Notiz</label><textarea id="notiz" class="field" rows="2" maxlength="500" bind:value={draft.notes}></textarea></div>
			<Btn type="submit" variant="default" size="lg" disabled={busy}>Speichern</Btn>
		{/snippet}
	</ActionForm>
	{#if draft.id}<div class="mt-4 flex justify-end">{#if sure}<ActionForm action="?/loeschen" class="" done="Gelöscht" ondone={() => (open = false)}><input type="hidden" name="id" value={draft.id} /><Btn type="submit" size="sm" variant="destructive">Wirklich löschen</Btn></ActionForm>{:else}<Btn size="sm" variant="ghost" onclick={() => (sure = true)}>Löschen</Btn>{/if}</div>{/if}
</Drawer>
