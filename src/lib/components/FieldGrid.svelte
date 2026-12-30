<!-- Zusatzfelder einer Methode, alle offen sichtbar -->
<script lang="ts">
	import type { ParamField, Params, ParamValue } from '#lib/methods.ts';
	import Chips from './Chips.svelte';
	import Combo from './Combo.svelte';
	import Stepper from './Stepper.svelte';

	let { fields, params = $bindable(), waters = [] }: { fields: ParamField[]; params: Params; waters?: string[] } = $props();
	const shown = $derived(fields.filter((f) => !f.old && (f.key !== 'waterType' || waters.length || params.waterType)));

	function set(key: string, v: ParamValue | null | undefined) {
		if (v == null || v === '') delete params[key];
		else params[key] = v;
	}
	const number = (key: string) => params[key] as number | undefined;
</script>

{#if shown.length}
	<div class="grid grid-cols-2 items-start gap-x-3 gap-y-4">
		{#each shown as f (f.key)}
			{#if f.type === 'number'}
				<Stepper label={f.label} unit={f.unit} step={f.step} start={f.start} min={f.min} max={f.max} bind:value={() => number(f.key), (v) => set(f.key, v)} />
			{:else if f.type === 'time'}
				<Stepper kind="time" label={f.label} start={f.start} max={7200} bind:value={() => number(f.key), (v) => set(f.key, v)} />
			{:else if f.type === 'select'}
				<div class="col-span-2"><Chips label={f.label} cols={f.options.length < 3 ? f.options.length : undefined} options={f.options.map((o) => ({ value: o, label: o }))} bind:value={() => params[f.key] as string | undefined, (v) => set(f.key, v)} /></div>
			{:else if f.type === 'text'}
				<div class="col-span-2"><Combo label={f.label} options={[...waters, ...f.options]} eager bind:value={() => (params[f.key] as string) ?? '', (v) => set(f.key, v)} /></div>
			{:else}
				<div class="col-span-2"><Chips label={f.label} cols={2} options={[{ value: true, label: 'Ja' }, { value: false, label: 'Nein' }]} bind:value={() => params[f.key] as boolean | undefined, (v) => set(f.key, v)} /></div>
			{/if}
		{/each}
	</div>
{/if}
