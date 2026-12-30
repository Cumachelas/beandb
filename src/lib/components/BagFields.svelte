<script lang="ts" module>
	export interface BagDraft { roastDate: string | null; weight: number | null; price: number | null; frozenAt?: string | null; thawedAt?: string | null; notes?: string | null }
	export const emptyBag = (): BagDraft => ({ roastDate: null, weight: null, price: null, frozenAt: null, thawedAt: null, notes: null });
</script>

<script lang="ts">
	import Chips from './Chips.svelte';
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
		<Stepper label="Inhalt" unit="g" step={50} start={250} max={50000} bind:value={bag.weight} />
		<Stepper label="Preis" unit="Fr." step={0.5} start={18} max={10000} bind:value={bag.price} />
	</div>
	<Chips cols={3} label="Packungsgrösse" options={[250, 500, 1000].map((v) => ({ value: v, label: v === 1000 ? '1 kg' : `${v} g` }))} bind:value={bag.weight} />
</div>
