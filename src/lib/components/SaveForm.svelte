<!-- Formular, das seinen Inhalt als JSON sendet und bei Verbindungsabbruch nichts verliert -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';
	import { notify } from '#lib/notify.svelte.ts';
	import Btn from './Btn.svelte';

	interface Props { payload: () => unknown; label?: string; done?: string; busy?: boolean; onsaved?: () => void; children: Snippet }
	let { payload, label = 'Speichern', done = 'Gespeichert', busy = false, onsaved, children }: Props = $props();
	let saving = $state(false);
	let error = $state('');
</script>

<form method="POST" class="grid gap-7 pb-32" {@attach enhance(({ formData, cancel }) => {
	if (saving || busy) return cancel();
	formData.set('payload', JSON.stringify(payload()));
	saving = true;
	error = '';
	return async ({ result, update }) => {
		if (result.type === 'error') error = 'Keine Verbindung zum Server. Deine Eingaben sind noch da, versuche es gleich nochmal.';
		else if (result.type === 'failure') error = String(result.data?.error ?? 'Das konnte nicht gespeichert werden.');
		else {
			onsaved?.();
			await update({ reset: false });
			notify.ok(done);
		}
		saving = false;
	};
})}>
	{@render children()}
	<div class="fixed inset-x-0 bottom-0 z-20 border-t-2 border-foreground bg-background px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:right-64">
		<div class="mx-auto max-w-2xl">
			{#if error}<p role="alert" class="mb-3 font-semibold text-cherry">{error}</p>{/if}
			<Btn type="submit" variant="default" size="lg" class="w-full" disabled={saving || busy}>{saving ? 'Speichert …' : busy ? 'Foto lädt …' : label}</Btn>
		</div>
	</div>
</form>
