<script lang="ts">
	import { untrack } from 'svelte';
	import type { Roaster } from '#lib/server/repo.ts';
	import PhotoPicker from './PhotoPicker.svelte';
	import SaveForm from './SaveForm.svelte';

	let { roaster }: { roaster?: Roaster } = $props();
	let form = $state(untrack(() => ({
		name: roaster?.name ?? '', location: roaster?.location ?? '', website: roaster?.website ?? '', notes: roaster?.notes ?? '', photoIds: [...(roaster?.photoIds ?? [])]
	})));
	let uploading = $state(0);
</script>

<SaveForm payload={() => $state.snapshot(form)} busy={uploading > 0} done="Hersteller gespeichert">
	<section class="grid gap-5">
		<div><label class="label" for="name">Name</label><input id="name" class="field text-lg font-bold" bind:value={form.name} required maxlength="120" autocomplete="off" autocapitalize="words" /></div>
		<div><label class="label" for="ort">Ort</label><input id="ort" class="field" bind:value={form.location} maxlength="200" placeholder="z. B. Zürich" autocomplete="off" /></div>
		<div><label class="label" for="web">Website</label><input id="web" class="field" inputmode="url" bind:value={form.website} maxlength="300" placeholder="roesterei.ch" autocomplete="off" autocapitalize="off" /></div>
		<div><label class="label" for="notiz">Notiz</label><textarea id="notiz" class="field" rows="3" maxlength="2000" bind:value={form.notes}></textarea></div>
		<div><span class="label">Logo oder Bild</span><PhotoPicker bind:ids={form.photoIds} bind:uploading max={1} /></div>
	</section>
</SaveForm>
