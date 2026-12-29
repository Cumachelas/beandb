<script lang="ts">
	import { untrack } from 'svelte';
	import type { BrewValues, MethodId } from '#lib/methods.ts';
	import SaveForm from './SaveForm.svelte';
	import ValueFields from './ValueFields.svelte';

	interface Props {
		method: MethodId;
		initial: { name: string; productId: number | null; notes: string | null; values: BrewValues };
		products: { id: number; name: string; roaster: string }[];
		grinders: { id: number; name: string }[];
	}
	let { method, initial, products, grinders }: Props = $props();
	let form = $state(untrack(() => ({ ...(JSON.parse(JSON.stringify(initial)) as typeof initial), newGrinder: '' })));
</script>

<SaveForm payload={() => ({ ...$state.snapshot(form), method })} label="Rezept speichern">
	<section class="grid gap-4">
		<div>
			<label class="label" for="name">Name</label>
			<input id="name" class="field" bind:value={form.name} required maxlength="120" placeholder="z. B. Kasuya 4:6" autocomplete="off" />
		</div>
		<div>
			<label class="label" for="produkt">Nur für ein Produkt (optional)</label>
			<select id="produkt" class="field" value={form.productId ?? ''} onchange={(e) => (form.productId = Number(e.currentTarget.value) || null)}>
				<option value="">Für alle Produkte</option>
				{#each products as p (p.id)}<option value={p.id}>{p.name} ({p.roaster})</option>{/each}
			</select>
		</div>
	</section>
	<ValueFields {method} bind:values={form.values} bind:newGrinder={form.newGrinder} {grinders} />
	<div>
		<label class="label" for="notiz">Notiz</label>
		<textarea id="notiz" class="field" rows="3" maxlength="2000" value={form.notes ?? ''} oninput={(e) => (form.notes = e.currentTarget.value || null)}></textarea>
	</div>
</SaveForm>
