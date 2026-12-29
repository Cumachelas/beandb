<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import type { BrewValues } from '#lib/methods.ts';
	import Chips from './Chips.svelte';
	import Stepper from './Stepper.svelte';

	let { values = $bindable(), valve }: { values: BrewValues; valve: boolean } = $props();

	function add() {
		const last = values.steps.at(-1);
		const bloom = values.params.bloomWater;
		const wait = values.params.bloomTime;
		values.steps.push({
			at: last ? last.at + (typeof wait === 'number' ? wait : 45) : 0,
			...(!last && typeof bloom === 'number' ? { water: bloom } : {}),
			...(valve ? { valve: last?.valve ?? 'offen' } : {})
		});
	}
</script>

<div class="grid gap-3">
	{#each values.steps as step, i (step)}
		<div class="panel grid gap-3 p-3">
			<div class="flex items-center justify-between">
				<span class="font-extrabold">{i + 1}. Schritt</span>
				<button type="button" aria-label="Schritt {i + 1} entfernen" class="-my-2 -mr-2 grid size-11 place-items-center text-muted-foreground" onclick={() => values.steps.splice(i, 1)}><Trash2 size={18} /></button>
			</div>
			<div class="grid grid-cols-2 gap-3">
				<Stepper kind="time" label="Ab" step={5} start={0} max={7200} bind:value={() => step.at, (v) => (step.at = v ?? 0)} />
				<Stepper label="Wasser bis" unit="g" step={5} start={values.steps[i - 1]?.water ?? 45} max={5000} bind:value={step.water} />
			</div>
			{#if valve}
				<div class="grid grid-cols-2 items-end gap-3">
					<Chips label="Ventil" cols={2} options={[{ value: 'offen', label: 'offen' }, { value: 'zu', label: 'zu' }]} bind:value={() => step.valve, (v) => (step.valve = v ?? undefined)} />
					<Stepper label="Andere Temp." unit="°C" start={(values.params.temp as number) ?? 94} min={1} max={100} bind:value={step.temp} />
				</div>
			{/if}
			<input class="field" aria-label="Notiz zu Schritt {i + 1}" placeholder="Notiz, z. B. schwenken" maxlength="120" value={step.note ?? ''} oninput={(e) => (step.note = e.currentTarget.value || undefined)} />
		</div>
	{/each}
	<button type="button" class="chip min-h-12 border-dashed" onclick={add}><Plus size={18} strokeWidth={3} /> Schritt</button>
	<p class="hint">Wasser ist immer die Gesamtmenge auf der Waage. Der Timer sagt die Schritte an.</p>
</div>
