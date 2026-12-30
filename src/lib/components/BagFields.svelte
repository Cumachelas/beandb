<script lang="ts" module>
	export interface BagDraft { roastDate: string | null; weight: number | null; price: number | null; frozenAt?: string | null; thawedAt?: string | null; notes?: string | null }
	export const emptyBag = (): BagDraft => ({ roastDate: null, weight: null, price: null, frozenAt: null, thawedAt: null, notes: null });
</script>

<script lang="ts">
	import Stepper from './Stepper.svelte';

	let { bag = $bindable() }: { bag: BagDraft } = $props();
	const id = $props.id();
</script>

<div class="grid gap-4">
	<div>
		<label class="label" for={id}>Röstdatum</label>
		<input {id} type="date" class="field" value={bag.roastDate ?? ''} onchange={(e) => (bag.roastDate = e.currentTarget.value || null)} />
	</div>
	<div class="grid grid-cols-2 gap-3">
		<Stepper label="Inhalt" unit="g" step={250} start={250} min={1} max={50000} bind:value={bag.weight} />
		<Stepper label="Preis" unit="Fr." step={0.5} start={18} max={10000} bind:value={bag.price} />
	</div>
</div>
