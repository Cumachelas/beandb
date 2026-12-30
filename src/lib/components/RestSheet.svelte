<!-- Nachgewogen: Restmenge einer Packung korrigieren -->
<script lang="ts">
	import { bagLeft } from '#lib/coffee.ts';
	import type { Bag } from '#lib/server/repo.ts';
	import ActionForm from './ActionForm.svelte';
	import Btn from './Btn.svelte';
	import Drawer from './Drawer.svelte';
	import Stepper from './Stepper.svelte';

	let { open = $bindable(), bag }: { open: boolean; bag: Bag | null } = $props();
	let rest = $state<number | null>(null);
	$effect(() => {
		if (!open || !bag) return;
		const left = bagLeft(bag);
		rest = left == null ? null : Math.round(left);
	});
</script>

<Drawer bind:open title="Restmenge korrigieren">
	{#if bag}
		<ActionForm action="?/rest" class="grid gap-5" done="Restmenge gespeichert" ondone={() => (open = false)}>
			<p>Leg die Bohnen auf die Waage. Ab dann rechnet beandb mit dieser Menge weiter.</p>
			<input type="hidden" name="id" value={bag.id} />
			<input type="hidden" name="payload" value={JSON.stringify({ rest })} />
			<Stepper big label="Noch drin" unit="g" step={1} start={100} max={bag.weight ?? 50000} bind:value={rest} />
			<Btn type="submit" variant="default" size="lg" disabled={rest == null}>Speichern</Btn>
		</ActionForm>
	{/if}
</Drawer>
