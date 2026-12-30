<!-- Werte vor dem Brühen, gemeinsam für Brühungen und Rezepte -->
<script lang="ts">
	import { num, ratioText } from '#lib/format.ts';
	import { METHODS, ratio, scale, type BrewValues, type MethodId } from '#lib/methods.ts';
	import type { Brewer, Grinder } from '#lib/server/repo.ts';
	import FieldGrid from './FieldGrid.svelte';
	import Btn from './Btn.svelte';
	import GearPicker from './GearPicker.svelte';
	import GrindInput from './GrindInput.svelte';
	import Stepper from './Stepper.svelte';

	interface Props {
		method: MethodId; values: BrewValues; grinders: Grinder[]; brewers: Brewer[]; newGrinder: string; newBrewer: string;
		waters?: string[];
	}
	let { method, values = $bindable(), grinders, brewers, newGrinder = $bindable(), newBrewer = $bindable(), waters = [] }: Props = $props();

	const m = $derived(METHODS[method]);
	const byYield = $derived(m.ratioBy === 'yield');
	const waterField = $derived(m.fields.find((f) => f.key === 'water'));
	const fields = $derived(m.fields.filter((f) => f.key !== 'water'));
	const current = $derived(ratio(method, values));
	const presets = $derived(byYield ? [1.5, 2, 2.5, 3] : method === 'moka' ? [8, 10, 12] : [15, 16, 17]);
	const grinder = $derived(newGrinder ? undefined : grinders.find((g) => g.id === values.grinderId));

	function setRatio(r: number) {
		values.dose ??= m.start.dose;
		const out = Math.round(values.dose * r);
		if (byYield) values.yield = out;
		else values.params.water = out;
	}

	// Aufgüsse, die nicht mehr zur Wassermenge passen, auf Wunsch mitziehen
	const lastPour = $derived(Math.max(0, ...values.steps.map((s) => s.water ?? 0)));
	const water = $derived(values.params.water as number | undefined);
	const mismatch = $derived(lastPour > 0 && water != null && lastPour !== water);
	function fitSteps() {
		const f = water! / lastPour;
		const bloom = values.params.bloomWater;
		if (typeof bloom === 'number') values.params.bloomWater = Math.round(bloom * f);
		values.steps = scale({ ...values, dose: 1 }, f).steps;
	}
</script>

<div class="grid grid-cols-2 gap-3">
	<Stepper big label="Kaffee" unit="g" step={0.1} start={m.start.dose} min={0.1} max={1000} bind:value={values.dose} />
	{#if byYield}
		<Stepper big label="Yield" unit="g" step={1} start={m.start.yield} min={0.1} max={5000} bind:value={values.yield} />
	{:else if waterField?.type === 'number'}
		<Stepper big label="Wasser" unit="g" step={5} start={waterField.start} max={5000} bind:value={() => values.params.water as number | undefined, (v) => { if (v == null) delete values.params.water; else values.params.water = v; }} />
	{/if}
</div>

<div>
	<div class="label flex justify-between"><span>Ratio</span><span class="figures text-lg leading-none font-black">{ratioText(current) || '–'}</span></div>
	<div class="grid gap-2" style="grid-template-columns: repeat({presets.length}, minmax(0, 1fr))">
		{#each presets as r (r)}
			<button type="button" class="chip figures px-1" aria-pressed={current != null && Math.abs(current - r) < 0.05} onclick={() => setRatio(r)}>1:{num(r)}</button>
		{/each}
	</div>
	{#if mismatch}
		<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
			<span>Die Aufgüsse enden bei {num(lastPour)} g.</span>
			<Btn size="sm" onclick={fitSteps}>An {num(water)} g anpassen</Btn>
		</div>
	{/if}
</div>

<GearPicker label="Mühle" placeholder="z. B. Comandante C40" items={grinders} bind:value={values.grinderId} bind:fresh={newGrinder} />

<GrindInput bind:value={values.grind} {grinder} />

<FieldGrid {fields} {waters} bind:params={values.params} />

<GearPicker label={byYield ? 'Maschine' : 'Gerät'} placeholder={byYield ? 'z. B. Linea Micra' : 'z. B. V60 Keramik weiss'} items={brewers} bind:value={values.brewerId} bind:fresh={newBrewer} />
