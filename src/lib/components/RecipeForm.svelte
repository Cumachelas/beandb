<script lang="ts">
	import { untrack } from 'svelte';
	import { METHODS, type BrewValues, type MethodId } from '#lib/methods.ts';
	import type { Brewer, Grinder } from '#lib/server/repo.ts';
	import SaveForm from './SaveForm.svelte';
	import StepsEditor from './StepsEditor.svelte';
	import Stepper from './Stepper.svelte';
	import ValueFields from './ValueFields.svelte';

	interface Props {
		method: MethodId;
		initial: { name: string; productId: number | null; source: string | null; notes: string | null; values: BrewValues };
		products: { id: number; name: string; roaster: string }[]; grinders: Grinder[]; brewers: Brewer[];
	}
	let { method, initial, products, grinders, brewers }: Props = $props();
	const m = $derived(METHODS[method]);
	let form = $state(untrack(() => ({ ...(JSON.parse(JSON.stringify(initial)) as typeof initial), newGrinder: '', newBrewer: '' })));
</script>

<SaveForm payload={() => ({ ...$state.snapshot(form), method })} label="Rezept speichern" done="Rezept gespeichert">
	<section class="grid gap-4">
		<div>
			<label class="label" for="name">Name</label>
			<input id="name" class="field text-lg font-bold" bind:value={form.name} required maxlength="120" placeholder="z. B. Sonntags-V60" autocomplete="off" />
		</div>
		<div>
			<label class="label" for="produkt">Für welchen Kaffee?</label>
			<select id="produkt" class="field" value={form.productId ?? ''} onchange={(e) => (form.productId = Number(e.currentTarget.value) || null)}>
				<option value="">Für alle</option>
				{#each products as p (p.id)}<option value={p.id}>{p.name} ({p.roaster})</option>{/each}
			</select>
		</div>
	</section>
	<section class="grid gap-5">
		<h2>Werte</h2>
		<ValueFields all {method} bind:values={form.values} bind:newGrinder={form.newGrinder} bind:newBrewer={form.newBrewer} {grinders} {brewers} />
		<div class="grid grid-cols-2 gap-3">
			<Stepper big kind="time" label="Ziel {m.timeLabel}" start={m.start.time} max={7200} bind:value={form.values.time} />
			{#if m.ratioBy === 'water'}<Stepper big label="Yield" unit="g" step={1} start={m.start.yield} min={0.1} max={5000} bind:value={form.values.yield} />{/if}
		</div>
	</section>
	{#if m.steps}
		<section class="grid gap-3"><h2>Aufgüsse</h2><StepsEditor bind:values={form.values} valve={m.valve} /></section>
	{/if}
	<section class="grid gap-4">
		<div>
			<label class="label" for="notiz">Anleitung und Notizen</label>
			<textarea id="notiz" class="field" rows="4" maxlength="2000" value={form.notes ?? ''} oninput={(e) => (form.notes = e.currentTarget.value || null)}></textarea>
		</div>
		<div>
			<label class="label" for="quelle">Von wem?</label>
			<input id="quelle" class="field" value={form.source ?? ''} oninput={(e) => (form.source = e.currentTarget.value || null)} maxlength="300" placeholder="Name oder Link, falls nicht von dir" autocomplete="off" />
		</div>
	</section>
</SaveForm>
