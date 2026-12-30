<!-- Aufgüsse als Liste, bearbeitet werden sie in einem eigenen Blatt -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { time } from '#lib/format.ts';
	import type { BrewValues } from '#lib/methods.ts';
	import { stepText } from '#lib/values.ts';
	import Btn from './Btn.svelte';
	import Drawer from './Drawer.svelte';
	import StepsEditor from './StepsEditor.svelte';

	let { values = $bindable(), valve }: { values: BrewValues; valve: boolean } = $props();
	let open = $state(false);
</script>

<div>
	<div class="mb-2 flex min-h-11 items-center justify-between gap-3">
		<h3>Aufgüsse</h3>
		<Btn size="sm" onclick={() => (open = true)}>{#if values.steps.length}Ändern{:else}<Plus size={18} strokeWidth={3} /> Planen{/if}</Btn>
	</div>
	{#if values.steps.length}
		<ol class="panel rows">
			{#each values.steps as s, i (i)}
				<li class="figures flex items-baseline gap-3 px-3.5 py-2"><span class="w-10 shrink-0 font-black">{time(s.at)}</span><span class="min-w-0 flex-1 font-medium">{stepText(s) || '–'}</span>{#if s.valve}<span class="shrink-0 text-sm font-bold">{s.valve}</span>{/if}</li>
			{/each}
		</ol>
	{:else}<p class="hint">Mit Plan sagt der Timer jeden Aufguss an.</p>{/if}
</div>

<Drawer bind:open title="Aufgüsse">
	<!-- Enter soll hier nicht das ganze Formular abschicken -->
	<div role="presentation" class="grid gap-4" onkeydown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault(); }}>
		<StepsEditor bind:values {valve} />
		<Btn variant="default" size="lg" onclick={() => (open = false)}>Fertig</Btn>
	</div>
</Drawer>
