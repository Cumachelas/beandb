<!-- Zusatzfelder einer Methode, Seltenes hinter „Mehr Details“ -->
<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import type { ParamField, Params, ParamValue } from '#lib/methods.ts';
	import Chips from './Chips.svelte';
	import Combo from './Combo.svelte';
	import Stepper from './Stepper.svelte';

	let { fields, params = $bindable(), laps = {}, waters = [] }: { fields: ParamField[]; params: Params; laps?: Record<string, number>; waters?: string[] } = $props();
	const id = $props.id();
	const main = $derived(fields.filter((f) => !f.more));
	const more = $derived(fields.filter((f) => f.more));
	const filled = $derived(more.filter((f) => params[f.key] !== undefined).length);

	function set(key: string, v: ParamValue | null | undefined) {
		if (v == null || v === '') delete params[key];
		else params[key] = v;
	}
	const number = (key: string) => params[key] as number | undefined;
</script>

{#snippet grid(list: ParamField[])}
	<div class="grid grid-cols-2 items-start gap-x-3 gap-y-4">
		{#each list as f (f.key)}
			{#if f.type === 'number'}
				<Stepper label={f.label} unit={f.unit} step={f.step} start={f.start} min={f.min} max={f.max} bind:value={() => number(f.key), (v) => set(f.key, v)} />
			{:else if f.type === 'time'}
				<Stepper kind="time" label={f.label} start={laps[f.key] ?? f.start} max={7200} bind:value={() => number(f.key), (v) => set(f.key, v)} />
			{:else if f.type === 'select'}
				<div>
					<label class="label" for="{id}-{f.key}">{f.label}</label>
					<select id="{id}-{f.key}" class="field h-13 font-semibold" value={params[f.key] ?? ''} onchange={(e) => set(f.key, e.currentTarget.value)}>
						<option value="">–</option>
						{#each f.options as o (o)}<option value={o}>{o}</option>{/each}
					</select>
				</div>
			{:else if f.type === 'text'}
				<Combo label={f.label} options={f.key === 'waterType' ? [...waters, ...f.options] : f.options} eager bind:value={() => (params[f.key] as string) ?? '', (v) => set(f.key, v)} />
			{:else}
				<Chips label={f.label} cols={2} options={[{ value: true, label: 'Ja' }, { value: false, label: 'Nein' }]} bind:value={() => params[f.key] as boolean | undefined, (v) => set(f.key, v)} />
			{/if}
		{/each}
	</div>
{/snippet}

{#if main.length}{@render grid(main)}{/if}
{#if more.length}
	<details class="group">
		<summary class="flex min-h-11 items-center gap-2 font-semibold text-leaf">
			<ChevronDown size={20} strokeWidth={3} class="transition-transform group-open:rotate-180" /> Mehr Details{filled ? ` (${filled})` : ''}
		</summary>
		<div class="pt-3">{@render grid(more)}</div>
	</details>
{/if}
