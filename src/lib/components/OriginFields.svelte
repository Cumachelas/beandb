<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { COUNTRIES, PROCESSES, VARIETIES, type Origin } from '#lib/coffee.ts';
	import Combo from './Combo.svelte';
	import Stepper from './Stepper.svelte';
	import TagInput from './TagInput.svelte';

	let { origins = $bindable(), blend }: { origins: Origin[]; blend: boolean } = $props();
	const names = PROCESSES.map((p) => p.name);
	const hint = (o: Origin) => PROCESSES.find((p) => p.name === o.process)?.hint;
</script>

<div class="grid gap-4">
	{#each origins as o, i (o)}
		<div class="grid gap-4 {blend ? 'panel p-3' : ''}">
			{#if blend}
				<div class="flex items-center justify-between">
					<span class="font-extrabold">Bohne {i + 1}</span>
					<button type="button" aria-label="Bohne {i + 1} entfernen" class="-my-2 -mr-2 grid size-11 place-items-center text-muted-foreground" onclick={() => origins.splice(i, 1)}><Trash2 size={18} /></button>
				</div>
			{/if}
			<div class="grid grid-cols-2 items-start gap-3">
				<Combo label="Land" options={COUNTRIES} bind:value={o.country} placeholder="z. B. Äthiopien" />
				<Combo label="Region" options={[]} bind:value={o.region} placeholder="z. B. Guji" />
			</div>
			<div>
				<Combo label="Aufbereitung" options={names} eager bind:value={o.process} placeholder="z. B. Gewaschen" />
				{#if hint(o)}<p class="hint mt-1.5">{hint(o)}</p>{/if}
			</div>
			<TagInput label="Varietäten" options={VARIETIES} max={12} placeholder="z. B. Heirloom" bind:value={() => o.varieties ?? [], (v) => (o.varieties = v)} />
			<div class="grid grid-cols-2 items-start gap-3">
				<Combo label="Farm, Produzent" options={[]} bind:value={o.farm} />
				<Combo label="Höhe (m ü. M.)" options={[]} bind:value={o.altitude} placeholder="1700–1900" />
			</div>
			<div class="grid grid-cols-2 items-start gap-3">
				<Combo label="Ernte" options={[]} bind:value={o.harvest} placeholder="z. B. 2026" />
				{#if blend}<Stepper label="Anteil" unit="%" step={5} start={50} max={100} bind:value={o.percent} />{/if}
			</div>
		</div>
	{/each}
	{#if blend}<button type="button" class="chip min-h-12 border-dashed" onclick={() => origins.push({})}><Plus size={18} strokeWidth={3} /> Bohne</button>{/if}
</div>
