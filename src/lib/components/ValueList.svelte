<!-- Brühwerte zum Lesen -->
<script lang="ts">
	import { num, ratioText, time } from '#lib/format.ts';
	import { METHODS, ratio, type BrewValues, type MethodId } from '#lib/methods.ts';

	let { method, values, grinder }: { method: MethodId; values: BrewValues; grinder: string | null } = $props();
	const m = $derived(METHODS[method]);
	const rows = $derived([
		...m.fields.filter((f) => values.params[f.key] !== undefined).map((f) => {
			const v = values.params[f.key];
			const text = f.type === 'number' ? `${num(v as number)} ${f.unit}` : f.type === 'time' ? time(v as number) : f.type === 'bool' ? (v ? 'Ja' : 'Nein') : String(v);
			return [f.label, text];
		}),
		...(grinder ? [['Mühle', grinder]] : []),
		...(values.grind ? [['Mahlgrad', values.grind]] : [])
	]);
	const main = $derived([
		['In', values.dose == null ? '–' : num(values.dose), values.dose == null ? '' : 'g'],
		['Yield', values.yield == null ? '–' : num(values.yield), values.yield == null ? '' : 'g'],
		['Zeit', time(values.time) || '–', ''],
		['Ratio', ratioText(ratio(method, values)) || '–', '']
	]);
</script>

<dl class="panel grid grid-cols-4 gap-1 px-2 py-4 text-center">
	{#each main as [label, value, unit] (label)}
		<div class="flex flex-col">
			<dt class="order-2 text-sm text-muted">{label}</dt>
			<dd class="figures text-xl font-bold">{value}{#if unit}<span class="text-sm font-medium text-muted"> {unit}</span>{/if}</dd>
		</div>
	{/each}
</dl>

{#if rows.length}
	<dl class="panel rows">
		{#each rows as [label, value] (label)}
			<div class="flex justify-between gap-4 px-4 py-2.5"><dt class="text-muted">{label}</dt><dd class="figures text-right font-semibold">{value}</dd></div>
		{/each}
	</dl>
{/if}

{#if values.steps.length}
	<section>
		<h2 class="mb-2">Aufgüsse</h2>
		<ol class="panel rows">
			{#each values.steps as s, i (i)}
				<li class="flex gap-4 px-4 py-2.5">
					<span class="figures w-12 shrink-0 font-bold">{time(s.at)}</span>
					<span class="flex-1">
						{[s.water != null ? `bis ${num(s.water)} g` : '', s.temp ? `${num(s.temp)} °C` : '', s.note ?? ''].filter(Boolean).join(', ') || '–'}
					</span>
					{#if s.valve}<span class="text-sm font-semibold text-leaf">Ventil {s.valve}</span>{/if}
				</li>
			{/each}
		</ol>
	</section>
{/if}
