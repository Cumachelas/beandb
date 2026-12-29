<!-- Alle Brühwerte einer Methode, gemeinsam für Brühungen und Rezepte -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { num, parseNum, ratioText, time } from '#lib/format.ts';
	import { METHODS, ratio, type BrewValues, type MethodId, type ParamValue } from '#lib/methods.ts';
	import Stepper from './Stepper.svelte';

	interface Props {
		method: MethodId;
		values: BrewValues;
		grinders: { id: number; name: string }[];
		newGrinder: string;
		target?: { time: number | null; laps: Record<string, number> };
	}
	let { method, values = $bindable(), grinders, newGrinder = $bindable(), target }: Props = $props();

	const m = $derived(METHODS[method]);
	const id = $props.id();
	let addGrinder = $state(false);

	function setParam(key: string, v: ParamValue | null | undefined) {
		if (v == null || v === '') delete values.params[key];
		else values.params[key] = v;
	}
	const numParam = (key: string) => values.params[key] as number | undefined;

	function bumpGrind(dir: number) {
		const n = parseNum(values.grind ?? '');
		if (n === undefined) return;
		const step = values.grind?.match(/[.,]/) ? 0.1 : 1;
		values.grind = num(Math.max(0, Math.round(((n ?? 0) + dir * step) * 100) / 100));
	}

	function addStep() {
		const last = values.steps.at(-1);
		values.steps.push({
			at: last ? last.at + 45 : 0,
			...(last ? {} : numParam('bloomWater') ? { water: numParam('bloomWater') } : {}),
			...(m.valve ? { valve: last?.valve ?? 'offen' } : {})
		});
	}
	const cumulative = $derived(Math.max(0, ...values.steps.map((s) => s.water ?? 0)));
</script>

<section class="grid gap-3">
	<div class="grid grid-cols-2 gap-3">
		<Stepper big label="In" unit="g" step={0.1} start={m.start.dose} min={0.1} max={1000} bind:value={values.dose} />
		<Stepper big label="Yield" unit="g" step={1} start={m.start.yield} min={0.1} max={5000} bind:value={values.yield} />
	</div>
	<div class="grid grid-cols-2 items-end gap-3">
		<Stepper big kind="time" label={m.timeLabel} start={target?.time ?? m.start.time} max={7200} bind:value={values.time} />
		<div class="flex h-16 flex-col items-center justify-center rounded-xl bg-leaf-soft text-leaf">
			<span class="text-sm font-medium">Ratio</span>
			<span class="figures text-xl font-bold">{ratioText(ratio(method, values)) || '–'}</span>
		</div>
	</div>
	<p class="text-sm text-muted">
		{m.timeLabel}: {m.timeHint}.{#if target?.time != null}{' '}Ziel: <span class="figures font-semibold text-ink">{time(target.time)}</span>{/if}
	</p>
</section>

<section class="grid gap-3">
	<h2>Mahlen</h2>
	<div>
		<label class="label" for="{id}-muehle">Mühle</label>
		{#if addGrinder || !grinders.length}
			<input id="{id}-muehle" class="field" bind:value={newGrinder} placeholder="Neue Mühle, z. B. Comandante C40" maxlength="80" autocomplete="off" />
		{:else}
			<div class="flex flex-wrap gap-2" id="{id}-muehle" role="group" aria-label="Mühle">
				{#each grinders as g (g.id)}
					<button type="button" class="chip" aria-pressed={values.grinderId === g.id}
						onclick={() => (values.grinderId = values.grinderId === g.id ? null : g.id)}>{g.name}</button>
				{/each}
				<button type="button" class="chip" aria-label="Neue Mühle" onclick={() => (addGrinder = true)}><Plus size={18} /></button>
			</div>
		{/if}
	</div>
	<div>
		<label class="label" for="{id}-grad">Mahlgrad</label>
		<div class="flex gap-2">
			<button type="button" class="btn text-2xl text-leaf" aria-label="Feiner, Zahl kleiner" onclick={() => bumpGrind(-1)}>−</button>
			<input id="{id}-grad" class="field figures text-center text-xl font-semibold" value={values.grind ?? ''} maxlength="40" autocomplete="off"
				placeholder="z. B. 24 oder 2.4.1" oninput={(e) => (values.grind = e.currentTarget.value || null)} />
			<button type="button" class="btn text-2xl text-leaf" aria-label="Gröber, Zahl grösser" onclick={() => bumpGrind(1)}>+</button>
		</div>
	</div>
</section>

<section class="grid gap-3">
	<h2>{m.name}</h2>
	<div class="grid grid-cols-2 gap-3">
		{#each m.fields as f (f.key)}
			{#if f.type === 'number'}
				<Stepper label={f.label} unit={f.unit} step={f.step} start={f.start} min={f.min} max={f.max}
					bind:value={() => numParam(f.key), (v) => setParam(f.key, v)} />
			{:else if f.type === 'time'}
				<Stepper kind="time" label={f.label} start={target?.laps[f.key] ?? f.start} max={7200}
					bind:value={() => numParam(f.key), (v) => setParam(f.key, v)} />
			{:else if f.type === 'select'}
				<div>
					<label class="label" for="{id}-{f.key}">{f.label}</label>
					<select id="{id}-{f.key}" class="field h-13" value={values.params[f.key] ?? ''} onchange={(e) => setParam(f.key, e.currentTarget.value)}>
						<option value="">–</option>
						{#each f.options as o (o)}<option value={o}>{o}</option>{/each}
					</select>
				</div>
			{:else}
				<fieldset>
					<legend class="label">{f.label}</legend>
					<div class="grid grid-cols-2 gap-2">
						{#each [true, false] as v (v)}
							<button type="button" class="chip h-13 justify-center" aria-pressed={values.params[f.key] === v}
								onclick={() => setParam(f.key, values.params[f.key] === v ? null : v)}>{v ? 'Ja' : 'Nein'}</button>
						{/each}
					</div>
				</fieldset>
			{/if}
		{/each}
	</div>
</section>

{#if m.steps}
	<section class="grid gap-3">
		<div>
			<h2>Aufgüsse</h2>
			<p class="text-sm text-muted">Wasser jeweils als Gesamtmenge auf der Waage. Der Timer zeigt den nächsten Schritt.</p>
		</div>
		{#each values.steps as step, i (step)}
			<div class="panel grid gap-3 p-3">
				<div class="flex items-center justify-between">
					<span class="font-semibold">Schritt {i + 1}</span>
					<button type="button" aria-label="Schritt {i + 1} entfernen" class="-my-2 -mr-2 grid size-11 place-items-center text-muted" onclick={() => values.steps.splice(i, 1)}><Trash2 size={18} /></button>
				</div>
				<div class="grid grid-cols-2 gap-3">
					<Stepper kind="time" label="Ab" step={5} start={0} max={7200} bind:value={() => step.at, (v) => (step.at = v ?? 0)} />
					<Stepper label="Wasser bis" unit="g" step={5} start={values.steps[i - 1]?.water ?? 45} max={5000} bind:value={step.water} />
				</div>
				{#if m.valve}
					<div class="grid grid-cols-2 items-end gap-3">
						<fieldset>
							<legend class="label">Ventil</legend>
							<div class="grid grid-cols-2 gap-2">
								{#each ['offen', 'zu'] as const as v (v)}
									<button type="button" class="chip h-13 justify-center px-2" aria-pressed={step.valve === v} onclick={() => (step.valve = v)}>{v}</button>
								{/each}
							</div>
						</fieldset>
						<Stepper label="Andere Temp." unit="°C" start={numParam('temp') ?? 94} min={1} max={100} bind:value={step.temp} />
					</div>
				{/if}
				<input class="field" aria-label="Notiz zu Schritt {i + 1}" placeholder="Notiz, z. B. schwenken" maxlength="120" value={step.note ?? ''}
					oninput={(e) => (step.note = e.currentTarget.value || undefined)} />
			</div>
		{/each}
		<button type="button" class="btn" onclick={addStep}><Plus size={20} /> Schritt</button>
		{#if cumulative && numParam('water') && cumulative !== numParam('water')}
			<p class="text-sm text-muted">Die Schritte enden bei {num(cumulative)} g, oben stehen {num(numParam('water'))} g Wasser.</p>
		{/if}
	</section>
{/if}
