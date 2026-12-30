<script lang="ts">
	import Camera from '@lucide/svelte/icons/camera';
	import Images from '@lucide/svelte/icons/images';
	import X from '@lucide/svelte/icons/x';

	let { ids = $bindable(), max = 12, uploading = $bindable(0) }: { ids: string[]; max?: number; uploading?: number } = $props();
	let error = $state('');

	/** Handyfotos vor dem Senden verkleinern. Kann der Browser das Format nicht lesen, geht das Original raus. */
	async function shrink(file: File): Promise<Blob> {
		try {
			const bmp = await createImageBitmap(file);
			const f = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
			const canvas = document.createElement('canvas');
			canvas.width = Math.round(bmp.width * f);
			canvas.height = Math.round(bmp.height * f);
			canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
			bmp.close();
			return await new Promise((done) => canvas.toBlob((b) => done(b ?? file), 'image/jpeg', 0.88));
		} catch {
			return file;
		}
	}

	async function add(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const files = [...(input.files ?? [])].slice(0, max === 1 ? 1 : max - ids.length);
		input.value = '';
		error = '';
		for (const file of files) {
			uploading++;
			try {
				const body = new FormData();
				body.set('photo', await shrink(file), 'foto.jpg');
				const res = await fetch('/api/photos', { method: 'POST', body });
				if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? (res.status === 413 ? 'Das Foto ist zu gross.' : 'Das Foto konnte nicht gespeichert werden.'));
				const { id } = await res.json();
				ids = max === 1 ? [id] : [...ids, id];
			} catch (err) {
				error = err instanceof TypeError ? 'Keine Verbindung. Versuche das Foto nochmal.' : (err as Error).message;
			} finally {
				uploading--;
			}
		}
	}
</script>

<div class="grid gap-2">
	{#if ids.length || uploading}
		<ul class="flex gap-2 overflow-x-auto">
			{#each ids as id (id)}
				<li class="relative shrink-0">
					<img src="/fotos/{id}?klein" alt="" class="size-28 rounded-brutalist border-2 border-foreground bg-muted object-cover" />
					<button type="button" aria-label="Foto entfernen" class="absolute top-0 right-0 grid size-11 place-items-center" onclick={() => (ids = ids.filter((x) => x !== id))}>
						<span class="grid size-7 place-items-center rounded-full border-2 border-ink bg-white text-ink"><X size={16} strokeWidth={2.5} /></span>
					</button>
				</li>
			{/each}
			{#if uploading}<li class="grid size-28 shrink-0 animate-pulse place-items-center rounded-brutalist bg-muted text-sm text-muted-foreground">Lädt …</li>{/if}
		</ul>
	{/if}
	{#if ids.length < max || max === 1}
		<div class="flex gap-2">
			<label class="chip min-h-12 flex-1 has-focus-visible:outline-3">
				<Camera size={20} /> Kamera
				<input type="file" accept="image/*" capture="environment" class="sr-only" onchange={add} />
			</label>
			<label class="chip min-h-12 flex-1 has-focus-visible:outline-3">
				<Images size={20} /> Galerie
				<input type="file" accept="image/*" multiple={max > 1} class="sr-only" onchange={add} />
			</label>
		</div>
	{/if}
	{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
</div>
