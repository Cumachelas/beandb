<script lang="ts">
	import { untrack } from 'svelte';
	import type { CupEntry } from '#lib/server/repo.ts';
	import PhotoPicker from './PhotoPicker.svelte';
	import SaveForm from './SaveForm.svelte';

	let { cup }: { cup?: CupEntry } = $props();
	let form = $state(untrack(() => ({ name: cup?.name ?? '', origin: cup?.origin ?? '', notes: cup?.notes ?? '', photoIds: [...(cup?.photoIds ?? [])] })));
	let uploading = $state(0);
</script>

<SaveForm payload={() => $state.snapshot(form)} busy={uploading > 0} done="Tasse gespeichert">
	<section class="grid gap-5">
		<div><span class="label">Bild</span><PhotoPicker bind:ids={form.photoIds} bind:uploading max={1} /></div>
		<div><label class="label" for="name">Name</label><input id="name" class="field text-lg font-bold" bind:value={form.name} required maxlength="80" placeholder="z. B. Blaue von Oma" autocomplete="off" /></div>
		<div><label class="label" for="herkunft">Herkunft</label><input id="herkunft" class="field" bind:value={form.origin} maxlength="200" placeholder="z. B. Töpferei in Lissabon, Flohmarkt, Geschenk" autocomplete="off" /></div>
		<div><label class="label" for="notiz">Notiz</label><textarea id="notiz" class="field" rows="3" maxlength="2000" bind:value={form.notes}></textarea></div>
	</section>
</SaveForm>
