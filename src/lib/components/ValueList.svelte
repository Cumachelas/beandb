<!-- Brühwerte zum Lesen -->
<script lang="ts">
	import { time } from '#lib/format.ts';
	import type { BrewValues, MethodId } from '#lib/methods.ts';
	import { detailRows, mainRows, stepText } from '#lib/values.ts';

	let { method, values, grinder, brewer }: { method: MethodId; values: BrewValues; grinder: string | null; brewer: string | null } = $props();
	const main = $derived(mainRows(method, values).map(([label, v]) => [label, ...(v ? v.split(' ') : ['–'])]));
	const rows = $derived(detailRows(method, values, grinder, brewer));
</script>

<dl class="panel grid grid-cols-2 overflow-hidden sm:grid-cols-4">
	{#each main as [label, value, unit], i (label)}
		<div class="flex flex-col p-3 {i % 2 ? 'border-l-2' : ''} {i > 1 ? 'border-t-2 sm:border-t-0' : ''} {i === 2 ? 'sm:border-l-2' : ''} border-foreground">
			<dt class="order-2 mt-1 text-sm font-medium text-muted-foreground">{label}</dt>
			<dd class="display figures text-[2.125rem]">{value}{#if unit}<span class="ml-1 text-base font-bold tracking-normal">{unit}</span>{/if}</dd>
		</div>
	{/each}
</dl>

{#if rows.length}
	<dl class="panel rows">
		{#each rows as [label, value] (label)}
			<div class="flex justify-between gap-4 px-4 py-2.5"><dt class="text-muted-foreground">{label}</dt><dd class="figures text-right font-bold">{value}</dd></div>
		{/each}
	</dl>
{/if}

{#if values.steps.length}
	<section>
		<h2 class="mb-3">Aufgüsse</h2>
		<ol class="panel rows">
			{#each values.steps as s, i (i)}
				<li class="flex items-baseline gap-4 px-4 py-3">
					<span class="figures w-11 shrink-0 text-lg font-black">{time(s.at)}</span>
					<span class="flex-1 font-medium">{stepText(s) || '–'}</span>
					{#if s.valve}<span class="shrink-0 rounded-[4px] border-2 border-foreground px-1.5 text-sm font-bold {s.valve === 'zu' ? 'bg-foreground text-background' : ''}">Ventil {s.valve}</span>{/if}
				</li>
			{/each}
		</ol>
	</section>
{/if}
