<script lang="ts">
	import { untrack } from 'svelte';
	import Combo from './Combo.svelte';
	import PhotoPicker from './PhotoPicker.svelte';
	import SaveForm from './SaveForm.svelte';

	type Fields = Record<'name' | 'roaster' | 'origin' | 'variety' | 'process' | 'roastLevel' | 'aromas' | 'notes', string> & { photoIds: string[] };
	let { initial, roasters, label }: { initial: Partial<Record<keyof Fields, unknown>>; roasters: string[]; label?: string } = $props();

	const s = (v: unknown) => (typeof v === 'string' ? v : '');
	let form = $state<Fields>(untrack(() => ({
		name: s(initial.name), roaster: s(initial.roaster), origin: s(initial.origin), variety: s(initial.variety), process: s(initial.process),
		roastLevel: s(initial.roastLevel), aromas: s(initial.aromas), notes: s(initial.notes), photoIds: [...((initial.photoIds as string[]) ?? [])]
	})));
	let uploading = $state(0);

	const PROCESS = ['Washed', 'Natural', 'Honey', 'Anaerob'];
	const LEVELS = ['Hell', 'Mittel', 'Dunkel', 'Omniroast'];
</script>

{#snippet choice(key: 'process' | 'roastLevel', title: string, options: string[])}
	<div>
		<label class="label" for={key}>{title}</label>
		<div class="mb-2 flex flex-wrap gap-2">
			{#each options as o (o)}
				<button type="button" class="chip" aria-pressed={form[key] === o} onclick={() => (form[key] = form[key] === o ? '' : o)}>{o}</button>
			{/each}
		</div>
		<input id={key} class="field" bind:value={form[key]} maxlength={key === 'process' ? 200 : 40} placeholder="oder eigener Text" autocomplete="off" />
	</div>
{/snippet}

<SaveForm payload={() => $state.snapshot(form)} busy={uploading > 0} {label}>
	<PhotoPicker bind:ids={form.photoIds} bind:uploading />
	<div>
		<label class="label" for="name">Name</label>
		<input id="name" class="field" bind:value={form.name} required maxlength="120" autocomplete="off" autocapitalize="words" />
	</div>
	<Combo label="Hersteller" bind:value={form.roaster} options={roasters} required />
	<div class="grid gap-4 sm:grid-cols-2">
		<div>
			<label class="label" for="origin">Herkunft</label>
			<input id="origin" class="field" bind:value={form.origin} maxlength="200" placeholder="Land, Region, Farm" autocomplete="off" />
		</div>
		<div>
			<label class="label" for="variety">Varietät</label>
			<input id="variety" class="field" bind:value={form.variety} maxlength="200" autocomplete="off" />
		</div>
	</div>
	{@render choice('process', 'Aufbereitung', PROCESS)}
	{@render choice('roastLevel', 'Röstgrad', LEVELS)}
	<div>
		<label class="label" for="aromas">Aromen</label>
		<input id="aromas" class="field" bind:value={form.aromas} maxlength="200" placeholder="wie auf der Packung" autocomplete="off" />
	</div>
	<div>
		<label class="label" for="notes">Notiz</label>
		<textarea id="notes" class="field" rows="3" maxlength="2000" bind:value={form.notes}></textarea>
	</div>
</SaveForm>
