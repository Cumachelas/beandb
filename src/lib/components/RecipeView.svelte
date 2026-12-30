<!-- Rezept lesen und auf eine andere Menge umrechnen -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import { scale, type BrewValues, type MethodId } from '#lib/methods.ts';
	import { shareText } from '#lib/values.ts';
	import Btn from './Btn.svelte';
	import ShareButton from './ShareButton.svelte';
	import Stepper from './Stepper.svelte';
	import ValueList from './ValueList.svelte';

	interface Props { name: string; method: MethodId; values: BrewValues; grinder?: string | null; brewer?: string | null; notes: string | null; brewHref: string; children?: Snippet }
	let { name, method, values, grinder = null, brewer = null, notes, brewHref, children }: Props = $props();
	let dose = $state(untrack(() => values.dose));
	const shown = $derived(dose && values.dose && dose !== values.dose ? scale(values, dose) : values);
	const href = $derived(shown === values ? brewHref : `${brewHref}&gramm=${dose}`);
</script>

<div class="grid gap-6">
	{#if notes}<p class="text-lg leading-snug whitespace-pre-line">{notes}</p>{/if}
	<ValueList {method} values={shown} {grinder} {brewer} />
	{#if values.dose}
		<section class="panel grid gap-3 p-4">
			<Stepper label="Umrechnen auf" unit="g Kaffee" step={0.5} start={values.dose} min={1} max={500} bind:value={dose} />
			{#if shown !== values}<div class="flex items-center justify-between gap-3"><p class="hint">Mengen angepasst, Zeiten bleiben. Bei viel mehr Kaffee etwas gröber mahlen.</p><Btn size="sm" onclick={() => (dose = values.dose)}>Zurück</Btn></div>{/if}
		</section>
	{/if}
	<div class="grid grid-cols-[1fr_auto] gap-3"><Btn variant="default" size="lg" {href}>Damit brühen</Btn><ShareButton title={name} text={shareText({ title: name, method, values: shown, grinder, brewer, notes })} /></div>
	{@render children?.()}
</div>
