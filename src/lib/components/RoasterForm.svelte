<script lang="ts">
	import { untrack } from 'svelte';
	import PhotoPicker from './PhotoPicker.svelte';
	import SaveForm from './SaveForm.svelte';

	interface Initial { name: string; location: string | null; website: string | null; notes: string | null; photoIds: string[] }
	let { initial }: { initial?: Initial } = $props();
	let form = $state(untrack(() => ({
		name: initial?.name ?? '', location: initial?.location ?? '', website: initial?.website ?? '', notes: initial?.notes ?? '', photoIds: [...(initial?.photoIds ?? [])]
	})));
	let uploading = $state(0);
</script>

<SaveForm payload={() => $state.snapshot(form)} busy={uploading > 0}>
	<div>
		<label class="label" for="name">Name</label>
		<input id="name" class="field" bind:value={form.name} required maxlength="120" autocomplete="off" />
	</div>
	<div>
		<label class="label" for="ort">Ort</label>
		<input id="ort" class="field" bind:value={form.location} maxlength="200" autocomplete="off" />
	</div>
	<div>
		<label class="label" for="website">Website</label>
		<input id="website" class="field" inputmode="url" bind:value={form.website} maxlength="300" autocapitalize="none" autocomplete="off" />
	</div>
	<div>
		<label class="label" for="notiz">Notiz</label>
		<textarea id="notiz" class="field" rows="3" maxlength="2000" bind:value={form.notes}></textarea>
	</div>
	<div>
		<span class="label">Logo</span>
		<PhotoPicker bind:ids={form.photoIds} bind:uploading max={1} />
	</div>
</SaveForm>
